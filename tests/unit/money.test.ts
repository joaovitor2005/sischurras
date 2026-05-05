import { describe, it, expect } from "vitest";
import {
  formatCents,
  parseBRLToCents,
  toCents,
  fromCents,
  addCents,
  multiplyCents,
  calculateChange,
  coversTotal,
} from "@/lib/money";

describe("formatCents", () => {
  it("formats zero as R$ 0,00", () => {
    expect(formatCents(0)).toBe("R$ 0,00");
  });

  it("formats 1050 as R$ 10,50", () => {
    expect(formatCents(1050)).toContain("10,50");
  });

  it("formats large values correctly", () => {
    expect(formatCents(100000)).toContain("1.000,00");
  });
});

describe("parseBRLToCents", () => {
  it("parses '10,50' to 1050", () => {
    expect(parseBRLToCents("10,50")).toBe(1050);
  });

  it("parses 'R$ 10,50' to 1050", () => {
    expect(parseBRLToCents("R$ 10,50")).toBe(1050);
  });

  it("parses '1.000,00' to 100000", () => {
    expect(parseBRLToCents("1.000,00")).toBe(100000);
  });

  it("returns 0 for empty string", () => {
    expect(parseBRLToCents("")).toBe(0);
  });

  it("returns 0 for non-numeric string", () => {
    expect(parseBRLToCents("abc")).toBe(0);
  });
});

describe("toCents / fromCents", () => {
  it("converts 10.50 to 1050 cents", () => {
    expect(toCents(10.5)).toBe(1050);
  });

  it("converts 1050 cents to 10.5 reais", () => {
    expect(fromCents(1050)).toBe(10.5);
  });

  it("rounds correctly for floating point", () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
  });
});

describe("addCents", () => {
  it("sums multiple values", () => {
    expect(addCents(100, 200, 300)).toBe(600);
  });

  it("returns 0 for empty args", () => {
    expect(addCents()).toBe(0);
  });

  it("handles large sums", () => {
    expect(addCents(99999, 1)).toBe(100000);
  });
});

describe("multiplyCents", () => {
  it("multiplies 500 by 3", () => {
    expect(multiplyCents(500, 3)).toBe(1500);
  });

  it("multiplies by 1", () => {
    expect(multiplyCents(750, 1)).toBe(750);
  });
});

describe("calculateChange", () => {
  it("calculates correct change", () => {
    expect(calculateChange(2000, 1500)).toBe(500);
  });

  it("returns 0 when exact amount paid", () => {
    expect(calculateChange(1500, 1500)).toBe(0);
  });

  it("returns 0 when underpaid (should never happen in valid flow)", () => {
    expect(calculateChange(1000, 1500)).toBe(0);
  });
});

describe("coversTotal", () => {
  it("returns true when overpaid", () => {
    expect(coversTotal(2000, 1500)).toBe(true);
  });

  it("returns true when exact", () => {
    expect(coversTotal(1500, 1500)).toBe(true);
  });

  it("returns false when underpaid", () => {
    expect(coversTotal(1000, 1500)).toBe(false);
  });
});
