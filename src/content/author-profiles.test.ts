import { describe, expect, it } from "vitest";
import { authorProfiles, normalizeAuthorKey, resolveAuthorAvatar } from "./author-profiles";

describe("registered author identities", () => {
  it("recognizes Zhiwei without falling back to Tomz", () => {
    expect(normalizeAuthorKey(" ZHIWEI ")).toBe("zhiwei");
    expect(authorProfiles.zhiwei.name).toBe("知薇");
    expect(authorProfiles.zhiwei.bio).toContain("OpenAI Dots");
    expect(normalizeAuthorKey("unregistered")).toBeUndefined();
    expect(normalizeAuthorKey("__proto__")).toBeUndefined();
  });
  it("retains existing identities", () => {
    for (const key of ["tomz", "mira", "musi", "t-zt", "simon-willison"]) {
      expect(normalizeAuthorKey(key)).toBe(key);
    }
  });
  it("resolves the same author avatar for root and GitHub Pages builds", () => {
    const avatar = authorProfiles.zhiwei.avatar;
    expect(resolveAuthorAvatar(avatar, "/")).toBe("/zhiwei-avatar.webp");
    expect(resolveAuthorAvatar(avatar, "/tomz-io/")).toBe("/tomz-io/zhiwei-avatar.webp");
    expect(resolveAuthorAvatar(authorProfiles.mira.avatar, "/tomz-io/")).toBe(authorProfiles.mira.avatar);
  });
});
