import { z } from "zod";

export const CATEGORIES = ["food", "transport", "leisure", "home", "health", "other"] as const;
export const CategorySchema = z.enum(CATEGORIES);
export type Category = z.infer<typeof CategorySchema>;

/** Calendar date in ISO format (YYYY-MM-DD), with no time or time zone. */
export const IsoDateSchema = z.iso.date();
export type IsoDate = string;

// Money is stored as integer cents to keep sums exact (see docs/adr/0001).
export const ExpenseSchema = z.object({
  id: z.uuid(),
  date: IsoDateSchema,
  amountCents: z.int().positive(),
  category: CategorySchema,
  description: z.string().min(1),
});
export type Expense = z.infer<typeof ExpenseSchema>;
export type NewExpense = Omit<Expense, "id">;

export interface DateRange {
  from: IsoDate;
  to: IsoDate;
}

export interface ExpenseFilter {
  from?: IsoDate | undefined;
  to?: IsoDate | undefined;
  category?: Category | undefined;
}

export interface CategoryTotal {
  category: Category;
  totalCents: number;
  count: number;
}

export interface CategorySummary extends DateRange {
  totalCents: number;
  categories: CategoryTotal[];
}

export function eurosToCents(euros: number): number {
  return Math.round(euros * 100);
}

export function centsToEuros(cents: number): number {
  return cents / 100;
}

/** Formats a date using the local calendar, not UTC. */
export function toIsoDate(date: Date): IsoDate {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function currentMonth(today: Date): DateRange {
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { from: toIsoDate(firstDay), to: toIsoDate(lastDay) };
}

// ISO dates compare correctly as plain strings.
export function filterExpenses(expenses: readonly Expense[], filter: ExpenseFilter): Expense[] {
  return expenses.filter(
    (expense) =>
      (filter.from === undefined || expense.date >= filter.from) &&
      (filter.to === undefined || expense.date <= filter.to) &&
      (filter.category === undefined || expense.category === filter.category),
  );
}

export function sortNewestFirst(expenses: readonly Expense[]): Expense[] {
  return expenses.toSorted((a, b) => b.date.localeCompare(a.date));
}

export function summarizeByCategory(expenses: readonly Expense[], range: DateRange): CategorySummary {
  const totals = new Map<Category, CategoryTotal>();
  for (const expense of filterExpenses(expenses, range)) {
    const total = totals.get(expense.category) ?? { category: expense.category, totalCents: 0, count: 0 };
    total.totalCents += expense.amountCents;
    total.count += 1;
    totals.set(expense.category, total);
  }

  const categories = [...totals.values()].sort((a, b) => b.totalCents - a.totalCents);
  const totalCents = categories.reduce((sum, category) => sum + category.totalCents, 0);
  return { ...range, totalCents, categories };
}
