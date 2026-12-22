import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

export function homepageAiRoute(env = process.env) {
  return {
    provider: String(env.HOMEPAGE_AI_PROVIDER || "opencode-go").trim(),
    model: String(env.HOMEPAGE_AI_MODEL || "").trim(),
  };
}

export function missingHomepageAiConfiguration(env = process.env) {
  const missing = [];
  if (!String(env.HOMEPAGE_AI_API_KEY || "").trim()) missing.push("HOMEPAGE_AI_API_KEY");
  if (!String(env.HOMEPAGE_AI_MODEL || "").trim()) missing.push("HOMEPAGE_AI_MODEL");
  if (!String(env.OPENCODE_SDK_ENTRY || "").trim()) missing.push("OPENCODE_SDK_ENTRY");
  return missing;
}

function structuredOutputFrom(result) {
  if (result?.error) {
    throw new Error("opencode_prompt_failed");
  }

  const response = result?.data ?? result;
  const info = response?.info;

  if (info?.error?.name === "StructuredOutputError") {
    throw new Error("structured_output_failed");
  }
  if (info?.error?.name === "APIError") {
    const status = Number.isInteger(info.error.data?.statusCode)
      ? info.error.data.statusCode
      : "unknown";
    const retryable = typeof info.error.data?.isRetryable === "boolean"
      ? info.error.data.isRetryable
      : "unknown";
    throw new Error(`model_error:APIError:status=${status}:retryable=${retryable}`);
  }
  if (info?.error?.name) {
    throw new Error(`model_error:${info.error.name}`);
  }

  const output = info?.structured;
  if (!output || typeof output !== "object" || Array.isArray(output)) {
    throw new Error("structured_output_missing");
  }

  return output;
}

// SDK 1.18.34's server.close() sends SIGTERM without waiting for exit.
// Keep the native child handle so a stalled request cannot orphan its server.
export async function withOpenCodeServer(config, auth, run) {
  const child = spawn("opencode", ["serve", "--hostname=127.0.0.1", "--port=0"], {
    stdio: ["ignore", "pipe", "ignore"],
    env: {
      ...process.env,
      OPENCODE_DISABLE_PROJECT_CONFIG: "1",
      OPENCODE_DISABLE_CLAUDE_CODE: "1",
      OPENCODE_PURE: "1",
      // Concurrent cold starts must not migrate the same SQLite database.
      OPENCODE_DB: ":memory:",
      OPENCODE_AUTH_CONTENT: JSON.stringify(auth),
      OPENCODE_CONFIG_CONTENT: JSON.stringify(config),
    },
  });
  const closed = new Promise((resolve) => child.once("close", resolve));
  try {
    let startup;
    const baseUrl = await new Promise((resolve, reject) => {
      const fail = () => reject(new Error("opencode_server_failed"));
      child.once("error", fail);
      child.once("exit", fail);
      startup = setTimeout(() => reject(new Error("opencode_startup_timeout")), 15_000);
      createInterface({ input: child.stdout }).on("line", (line) => {
        const match = /^opencode server listening on (http:\/\/127\.0\.0\.1:\d+)\s*$/.exec(line);
        if (match) resolve(match[1]);
      });
    }).finally(() => clearTimeout(startup));
    return await run(baseUrl);
  } finally {
    // Never look up a PID by name or port. Only signal this invocation's child.
    let force;
    if (child.exitCode === null && child.signalCode === null && child.pid) {
      child.kill("SIGTERM");
      force = setTimeout(() => child.kill("SIGKILL"), 2_000);
    }
    await closed;
    clearTimeout(force);
  }
}

// Bound each inference request for both the homepage and the idea map.
export async function withHomepagePromptDeadline(task, timeoutMs = 120_000) {
  const controller = new AbortController();
  let timeoutId;
  const deadline = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error(`opencode_prompt_timeout:${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([
      Promise.resolve().then(() => task(controller.signal)),
      deadline,
    ]);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function runHomepageStructuredPrompt({
  title,
  prompt,
  schema,
  retryCount = 1,
  timeoutMs,
}) {
  const missing = missingHomepageAiConfiguration();
  if (missing.length > 0) return null;

  const route = homepageAiRoute();
  const apiKey = process.env.HOMEPAGE_AI_API_KEY.trim();
  const sdkEntry = process.env.OPENCODE_SDK_ENTRY.trim();

  const { createOpencodeClient } = await import(pathToFileURL(sdkEntry).href);
  if (typeof createOpencodeClient !== "function") throw new Error("opencode_runtime_unavailable");

  const auth = { [route.provider]: { type: "api", key: apiKey } };
  const config = {
    model: `${route.provider}/${route.model}`,
    enabled_providers: [route.provider],
    share: "disabled",
    autoupdate: false,
    snapshot: false,
    instructions: [],
    mcp: {},
    formatter: false,
    lsp: false,
    permission: {
      edit: "deny",
      bash: "deny",
      webfetch: "deny",
      doom_loop: "deny",
      external_directory: "deny",
    },
    tools: {
      read: false,
      glob: false,
      grep: false,
      bash: false,
      edit: false,
      write: false,
      patch: false,
      apply_patch: false,
      webfetch: false,
      websearch: false,
      task: false,
      skill: false,
    },
  };

  return withOpenCodeServer(config, auth, async (baseUrl) => {
    const client = createOpencodeClient({ baseUrl });
    try {
      const created = await client.session.create({
        title: title || "Tomz.io Homepage AI",
      }, { signal: AbortSignal.timeout(15_000) });
      if (created?.error) throw new Error("opencode_session_create_failed");

      const session = created?.data ?? created;
      const sessionId = session?.id;
      if (!sessionId) throw new Error("opencode_session_create_failed");

      const result = await withHomepagePromptDeadline((signal) => client.session.prompt({
        sessionID: sessionId,
        model: {
          providerID: route.provider,
          modelID: route.model,
        },
        parts: [{ type: "text", text: prompt }],
        format: {
          type: "json_schema",
          schema,
          retryCount,
        },
      }, { signal }), timeoutMs);

      return structuredOutputFrom(result);
    } finally {
      await client.instance.dispose(undefined, { signal: AbortSignal.timeout(2_000) }).catch(() => {});
    }
  });
}
