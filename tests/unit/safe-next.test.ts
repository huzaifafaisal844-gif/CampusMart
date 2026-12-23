import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext (open-redirect guard)", () => {
  it("keeps internal paths with query", () => expect(safeNext("/products/12?x=1")).toBe("/products/12?x=1"));
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", undefined, 42])("rejects %s", (v) =>
    expect(safeNext(v)).toBe("/account"));
  it("uses the given fallback", () => expect(safeNext("//x", "/")).toBe("/"));
});
