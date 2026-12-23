import { describe, expect, it } from "vitest";
import { catalogueKey, paramsFromKey } from "@/lib/catalogue-key";

const key = (qs: string) => catalogueKey(new URLSearchParams(qs));

describe("catalogue ISR key", () => {
  it("gives the default view one key, whatever junk or defaults come with it", () => {
    expect(key("")).toBe("all");
    expect(key("sort=new&utm_source=x&min=&q=")).toBe("all");
  });
  it("is the same for the same search in any parameter order", () => {
    expect(key("sort=price-asc&q=calculus&max=3000")).toBe(key("max=3000&q=calculus&sort=price-asc"));
  });
  it("round-trips the validated filters", () => {
    expect(paramsFromKey(key("q=casio&category=electronics/calculators&min=500&sort=price-desc"))).toMatchObject({ q: "casio", category: "electronics/calculators", min: 500, sort: "price-desc" });
  });
  it("drops invalid values instead of caching a page for them", () => {
    expect(key("category=../../etc&min=-4&sort=random")).toBe("all");
  });
});
