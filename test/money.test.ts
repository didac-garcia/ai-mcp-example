import { describe, expect, it } from "vitest";
import { eurosToCents } from "../src/tools/money.js";

describe("eurosToCents", () => {
  it("converts euros to whole cents without floating point drift", () => {
    expect(eurosToCents(0.1) + eurosToCents(0.2)).toBe(30);
    expect(eurosToCents(19.99)).toBe(1999);
  });
});
