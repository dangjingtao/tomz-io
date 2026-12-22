import { describe, expect, it, vi } from "vitest";
import { withHomepagePromptDeadline } from "./homepage-ai-opencode.mjs";

describe("optional homepage AI prompt deadline", () => {
  it("gives each request two minutes before aborting", async () => {
    vi.useFakeTimers();
    try {
      let signal;
      const result = withHomepagePromptDeadline((requestSignal) => {
        signal = requestSignal;
        return new Promise(() => {});
      });
      const expired = expect(result).rejects.toThrow("opencode_prompt_timeout:120000ms");
      await vi.advanceTimersByTimeAsync(119_999);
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
