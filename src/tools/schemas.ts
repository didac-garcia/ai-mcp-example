import { z } from "zod";
import { CategorySchema, IsoDateSchema, type Expense } from "../domain.js";
import { centsToEuros } from "./money.js";

/** An expense as the tools return it: in euros, while the domain works in cents. */
export const ExpenseOutputSchema = z.object({
  id: z.uuid(),
  date: IsoDateSchema,
  amount: z.number().describe("Amount in euros"),
  category: CategorySchema,
  description: z.string(),
});

export function toExpenseOutput({ amountCents, ...expense }: Expense) {
  return { ...expense, amount: centsToEuros(amountCents) };
}

export const DateRangeInputSchema = z.object({
  from: IsoDateSchema.optional().describe("First day of the range, inclusive (YYYY-MM-DD)"),
  to: IsoDateSchema.optional().describe("Last day of the range, inclusive (YYYY-MM-DD)"),
});

export const isOrderedRange = (range: { from?: string | undefined; to?: string | undefined }) =>
  range.from === undefined || range.to === undefined || range.from <= range.to;
export const UNORDERED_RANGE_MESSAGE = "'from' must be on or before 'to'";
