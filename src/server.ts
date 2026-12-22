import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import {
  CategorySchema,
  IsoDateSchema,
  centsToEuros,
  currentMonth,
  eurosToCents,
  filterExpenses,
  sortNewestFirst,
  summarizeByCategory,
  toIsoDate,
  type Expense,
} from "./domain.js";
import type { ExpenseRepository } from "./repository.js";

const TOOL_NAMES = {
  listExpenses: "list_expenses",
  summaryByCategory: "summary_by_category",
  addExpense: "add_expense",
  deleteExpense: "delete_expense",
} as const;

export interface ServerDependencies {
  repository: ExpenseRepository;
  /** Injected so that "today" and "this month" are testable. */
  now: () => Date;
}

const ExpenseOutputSchema = z.object({
  id: z.uuid(),
  date: IsoDateSchema,
  amount: z.number().describe("Amount in euros"),
  category: CategorySchema,
  description: z.string(),
});

const DateRangeInputSchema = z.object({
  from: IsoDateSchema.optional().describe("First day of the range, inclusive (YYYY-MM-DD)"),
  to: IsoDateSchema.optional().describe("Last day of the range, inclusive (YYYY-MM-DD)"),
});

const isOrderedRange = (range: { from?: string | undefined; to?: string | undefined }) =>
  range.from === undefined || range.to === undefined || range.from <= range.to;
const UNORDERED_RANGE_MESSAGE = "'from' must be on or before 'to'";

export function createServer({ repository, now }: ServerDependencies): McpServer {
  const server = new McpServer({ name: "expenses", version: "1.0.0" });

  server.registerTool(
    TOOL_NAMES.listExpenses,
    {
      title: "List expenses",
      description:
        "Lists the user's personal expenses, newest first. " +
        "Optionally filters by an inclusive date range and by category. " +
        "Use it to look up individual expenses or to find the id of an expense to delete.",
      inputSchema: DateRangeInputSchema.extend({
        category: CategorySchema.optional().describe("Only return expenses in this category"),
      }).refine(isOrderedRange, UNORDERED_RANGE_MESSAGE),
      outputSchema: { expenses: z.array(ExpenseOutputSchema) },
      annotations: { readOnlyHint: true },
    },
    async (filter) => {
      const expenses = sortNewestFirst(filterExpenses(await repository.getAll(), filter));
      return success({ expenses: expenses.map(toExpenseOutput) });
    },
  );

  server.registerTool(
    TOOL_NAMES.summaryByCategory,
    {
      title: "Summarize expenses by category",
      description:
        "Returns the total spent in each category within an inclusive date range, sorted from highest to lowest, " +
        "plus the overall total. Amounts are in euros. " +
        "Give both 'from' and 'to', or neither to use the current calendar month. " +
        "Use it for questions such as 'what did I spend the most on this month?'.",
      inputSchema: DateRangeInputSchema.refine(
        (range) => (range.from === undefined) === (range.to === undefined),
        "Give both 'from' and 'to', or neither",
      ).refine(isOrderedRange, UNORDERED_RANGE_MESSAGE),
      outputSchema: {
        from: IsoDateSchema,
        to: IsoDateSchema,
        total: z.number().describe("Total in euros"),
        categories: z.array(
          z.object({ category: CategorySchema, total: z.number().describe("Total in euros"), count: z.int() }),
        ),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ from, to }) => {
      const range = from !== undefined && to !== undefined ? { from, to } : currentMonth(now());
      const summary = summarizeByCategory(await repository.getAll(), range);
      return success({
        from: summary.from,
        to: summary.to,
        total: centsToEuros(summary.totalCents),
        categories: summary.categories.map(({ category, totalCents, count }) => ({
          category,
          total: centsToEuros(totalCents),
          count,
        })),
      });
    },
  );

  server.registerTool(
    TOOL_NAMES.addExpense,
    {
      title: "Add an expense",
      description:
        "Records a new expense and returns it with its generated id. " +
        "If no date is given, today's date is used.",
      inputSchema: {
        amount: z.number().positive().multipleOf(0.01).describe("Amount in euros, with at most two decimals"),
        category: CategorySchema,
        description: z.string().trim().min(1).max(200).describe("Short description, such as 'Lunch at work'"),
        date: IsoDateSchema.optional().describe("Date of the expense (YYYY-MM-DD). Defaults to today"),
      },
      outputSchema: { expense: ExpenseOutputSchema },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    },
    async ({ amount, category, description, date }) => {
      const expense = await repository.add({
        date: date ?? toIsoDate(now()),
        amountCents: eurosToCents(amount),
        category,
        description,
      });
      return success({ expense: toExpenseOutput(expense) });
    },
  );

  server.registerTool(
    TOOL_NAMES.deleteExpense,
    {
      title: "Delete an expense",
      description:
        "Permanently deletes one expense by its id and returns the deleted expense. " +
        `Use ${TOOL_NAMES.listExpenses} first to find the id.`,
      inputSchema: { id: z.uuid().describe("Id of the expense to delete") },
      outputSchema: { expense: ExpenseOutputSchema },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    },
    async ({ id }) => {
      const expense = await repository.delete(id);
      if (expense === undefined) {
        return failure(`No expense found with id '${id}'. Use ${TOOL_NAMES.listExpenses} to see the existing ids.`);
      }
      return success({ expense: toExpenseOutput(expense) });
    },
  );

  return server;
}

function toExpenseOutput({ amountCents, ...expense }: Expense) {
  return { ...expense, amount: centsToEuros(amountCents) };
}

// The text copy is for clients that do not read structured content.
function success(structuredContent: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(structuredContent, null, 2) }],
    structuredContent,
  };
}

function failure(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}
