import { describe, expect, it } from "vitest";
import {
  currentMonth,
  eurosToCents,
  filterExpenses,
  IsoDateSchema,
  sortNewestFirst,
  summarizeByCategory,
  toIsoDate,
  type Expense,
} from "../src/domain.js";

const expense = (date: string, amountCents: number, category: Expense["category"]): Expense => ({
  id: crypto.randomUUID(),
  date,
  amountCents,
  category,
  description: "Test expense",
});

const EXPENSES = [
  expense("2026-11-30", 1000, "food"),
  expense("2026-12-01", 1050, "food"),
  expense("2026-12-15", 4000, "home"),
  expense("2026-12-20", 1, "food"),
  expense("2026-12-31", 2500, "leisure"),
  expense("2027-01-01", 9999, "home"),
];

describe("summarizeByCategory", () => {
  it("totals each category within the inclusive range, highest first", () => {
    const summary = summarizeByCategory(EXPENSES, { from: "2026-12-01", to: "2026-12-31" });

    expect(summary).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
      totalCents: 7551,
      categories: [
        { category: "home", totalCents: 4000, count: 1 },
        { category: "leisure", totalCents: 2500, count: 1 },
        { category: "food", totalCents: 1051, count: 2 },
      ],
    });
  });

  it("returns an empty summary when no expense is in the range", () => {
    const summary = summarizeByCategory(EXPENSES, { from: "2025-01-01", to: "2025-01-31" });

    expect(summary.totalCents).toBe(0);
    expect(summary.categories).toEqual([]);
  });
});

describe("filterExpenses", () => {
  it("filters by date range and category", () => {
    const result = filterExpenses(EXPENSES, { from: "2026-12-01", to: "2027-01-31", category: "home" });

    expect(result.map((e) => e.date)).toEqual(["2026-12-15", "2027-01-01"]);
  });

  it("returns every expense when the filter is empty", () => {
    expect(filterExpenses(EXPENSES, {})).toHaveLength(EXPENSES.length);
  });
});

describe("sortNewestFirst", () => {
  it("sorts by date without changing the original list", () => {
    const expenses = [expense("2026-12-01", 100, "food"), expense("2026-12-20", 200, "home")];

    expect(sortNewestFirst(expenses).map((e) => e.date)).toEqual(["2026-12-20", "2026-12-01"]);
    expect(expenses.map((e) => e.date)).toEqual(["2026-12-01", "2026-12-20"]);
  });
});

describe("money", () => {
  it("converts euros to whole cents without floating point drift", () => {
    expect(eurosToCents(0.1) + eurosToCents(0.2)).toBe(30);
    expect(eurosToCents(19.99)).toBe(1999);
  });
});

describe("dates", () => {
  it("formats dates with the local calendar", () => {
    expect(toIsoDate(new Date(2026, 0, 1, 0, 30))).toBe("2026-01-01");
  });

  it("computes the current month, including leap years", () => {
    expect(currentMonth(new Date(2028, 1, 10))).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });

  it("rejects dates that do not exist", () => {
    expect(IsoDateSchema.safeParse("2026-02-29").success).toBe(false);
    expect(IsoDateSchema.safeParse("2028-02-29").success).toBe(true);
  });
});
