import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { describe, expect, it, vi } from "vitest";
import { withHomepagePromptDeadline, withOpenCodeServer } from "./homepage-ai-opencode.mjs";

describe("optional homepage AI prompt deadline", () => {
  it.each([
    ["homepage", undefined, 120_000],
    ["idea pair", 300_000, 300_000],
  ])("honors the full %s deadline before aborting", async (_, timeoutMs, expected) => {
    vi.useFakeTimers();
    try {
      let signal;
      const result = withHomepagePromptDeadline((requestSignal) => {
        signal = requestSignal;
        return new Promise(() => {});
      }, timeoutMs);
      const expired = expect(result).rejects.toThrow(`opencode_prompt_timeout:${expected}ms`);
      await vi.advanceTimersByTimeAsync(expected - 1);
      expect(signal.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await expired;
      expect(signal.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("preserves successful structured output without aborting the request", async () => {
    let observedSignal;
    const value = await withHomepagePromptDeadline(async (signal) => {
      observedSignal = signal;
      return { items: [{ sourceId: "writing:example" }] };
    }, 100);

    expect(value).toEqual({ items: [{ sourceId: "writing:example" }] });
    expect(observedSignal.aborted).toBe(false);
  });

  it("aborts a stalled prompt so the generator can take its deterministic fallback", async () => {
    let observedSignal;
    await expect(withHomepagePromptDeadline((signal) => {
      observedSignal = signal;
      return new Promise(() => {});
    }, 10)).rejects.toThrow("opencode_prompt_timeout:10ms");

    expect(observedSignal.aborted).toBe(true);
  });

  it("propagates an immediate model error without waiting for the deadline", async () => {
    await expect(withHomepagePromptDeadline(async () => {
      throw new Error("model_error:upstream");
    }, 100)).rejects.toThrow("model_error:upstream");
  });
});

vi.mock("node:child_process", () => ({ spawn: vi.fn() }));

function mockServer() {
  const child = Object.assign(new EventEmitter(), {
    stdout: new PassThrough(),
    pid: 123,
    exitCode: null,
    signalCode: null,
    kill: vi.fn(),
  });
  spawn.mockReturnValueOnce(child);
  return child;
}

describe("isolated OpenCode server lifetime", () => {
  it("waits for the stalled child to close and only escalates after the grace period", async () => {
    vi.useFakeTimers();
    try {
      const child = mockServer();
      const finished = vi.fn();
      const result = withOpenCodeServer({}, {}, () =>
        withHomepagePromptDeadline(() => new Promise(() => {})),
      ).finally(finished);
      const rejected = expect(result).rejects.toThrow("opencode_prompt_timeout:120000ms");
      child.stdout.write("opencode server listening on http://127.0.0.1:4111\n");
      await vi.advanceTimersByTimeAsync(120_000);
      expect(child.kill.mock.calls).toEqual([["SIGTERM"]]);
      await vi.advanceTimersByTimeAsync(1_999);
      expect(child.kill).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(child.kill.mock.calls).toEqual([["SIGTERM"], ["SIGKILL"]]);
      expect(finished).not.toHaveBeenCalled();
      child.emit("close");
      await rejected;
    } finally {
      vi.useRealTimers();
    }
  });

  it("also cleans up a child that never reports its listening port", async () => {
    vi.useFakeTimers();
    try {
      const child = mockServer();
      child.kill.mockImplementation(() => child.emit("close"));
      const run = vi.fn();
      const result = withOpenCodeServer({}, {}, run);
      const rejected = expect(result).rejects.toThrow("opencode_startup_timeout");
      await vi.advanceTimersByTimeAsync(15_000);
      await rejected;
      expect(run).not.toHaveBeenCalled();
      expect(child.kill.mock.calls).toEqual([["SIGTERM"]]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps credentials in each child and never kills an already closed server", async () => {
    const parent = process.env.OPENCODE_AUTH_CONTENT;
    const child = mockServer();
    const result = withOpenCodeServer({}, { test: "only" }, (url) => {
      expect(process.env.OPENCODE_AUTH_CONTENT).toBe(parent);
      expect(spawn.mock.lastCall[2].env.OPENCODE_DB).toBe(":memory:");
      expect(spawn.mock.lastCall[2].env.OPENCODE_AUTH_CONTENT).toBe('{"test":"only"}');
      return url;
    });
    child.kill.mockImplementation(() => child.emit("close"));
    child.stdout.write("opencode server listening on http://127.0.0.1:4123\n");
    expect(await result).toBe("http://127.0.0.1:4123");
    expect(child.kill.mock.calls).toEqual([["SIGTERM"]]);

    const failed = mockServer();
    const early = withOpenCodeServer({}, {}, vi.fn());
    failed.exitCode = 1;
    failed.emit("exit", 1);
    failed.emit("close", 1);
    await expect(early).rejects.toThrow("opencode_server_failed");
    expect(failed.kill).not.toHaveBeenCalled();
  });
});
