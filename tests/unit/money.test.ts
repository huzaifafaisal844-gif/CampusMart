import { describe, expect, it } from "vitest";
import { formatPrice, lineTotal, toCents } from "@/lib/money";

describe("money", () => {
  it("formats paisa as rupees with grouping", () => expect(formatPrice(430400)).toBe("Rs 4,304"));
  it("converts rupees to integer paisa without float drift", () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });
  it("totals order lines in integer paisa", () =>
    expect(lineTotal([{ unitPriceCents: 1999, quantity: 3 }, { unitPriceCents: 50, quantity: 1 }])).toBe(6047));
});
