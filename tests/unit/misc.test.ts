import { describe, expect, it } from "vitest";
import { rateLimit } from "@/lib/rate-limit";
import { decodeCursor, encodeCursor } from "@/lib/cursor";
import { marginDrift } from "@/lib/art";

describe("rate limit", () => {
  it("blocks the 6th login attempt inside the window and resets after it", () => {
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) expect(rateLimit("k1", 5, 60_000, t).ok).toBe(true);
    expect(rateLimit("k1", 5, 60_000, t).ok).toBe(false);
    expect(rateLimit("k1", 5, 60_000, t + 60_001).ok).toBe(true);
  });
});

describe("keyset cursor", () => {
  it("round-trips", () => expect(decodeCursor(encodeCursor({ v: 1500, id: 7 }))).toEqual({ v: 1500, id: 7 }));
  it("rejects tampered cursors", () => {
    expect(decodeCursor("not-base64-json")).toBeNull();
    expect(decodeCursor(Buffer.from('{"v":1,"id":"1 or 1=1"}').toString("base64url"))).toBeNull();
  });
});

describe("generative art", () => {
  it("is deterministic per seed and differs between seeds", () => {
    const a = marginDrift("robotics-club", { width: 400, height: 300 });
    expect(marginDrift("robotics-club", { width: 400, height: 300 })).toEqual(a);
    expect(marginDrift("debating-society", { width: 400, height: 300 }).paths).not.toEqual(a.paths);
    expect(a.paths.length).toBeGreaterThan(5);
  });
});
