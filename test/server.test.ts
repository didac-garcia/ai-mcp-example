import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ExpenseRepository } from "../src/repository.js";
import { createServer } from "../src/server.js";

const TODAY = new Date(2026, 11, 21);

describe("MCP server", () => {
  let directory: string;
  let client: Client;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "expenses-test-"));
    const repository = new ExpenseRepository(join(directory, "expenses.json"));
    const server = createServer({ repository, now: () => TODAY });

    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    client = new Client({ name: "test-client", version: "1.0.0" });
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  });

  afterEach(async () => {
    await client.close();
    await rm(directory, { recursive: true, force: true });
  });

  it("lists the four tools", async () => {
    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "add_expense",
      "delete_expense",
      "list_expenses",
      "summary_by_category",
    ]);
  });

  it("adds an expense dated today and includes it in this month's summary", async () => {
    const added = await client.callTool({
      name: "add_expense",
      arguments: { amount: 12, category: "food", description: "Lunch" },
    });
    expect(added.structuredContent).toMatchObject({ expense: { date: "2026-12-21", amount: 12 } });

    const summary = await client.callTool({ name: "summary_by_category", arguments: {} });
    expect(summary.structuredContent).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
      total: 12,
      categories: [{ category: "food", total: 12, count: 1 }],
    });
  });

  it("lists expenses newest first", async () => {
    for (const date of ["2026-12-01", "2026-12-20", "2026-12-10"]) {
      await client.callTool({
        name: "add_expense",
        arguments: { amount: 12, category: "food", description: "Lunch", date },
      });
    }

    const result = await client.callTool({ name: "list_expenses", arguments: {} });

    expect(result.structuredContent).toMatchObject({
      expenses: [{ date: "2026-12-20" }, { date: "2026-12-10" }, { date: "2026-12-01" }],
    });
  });

  it("returns a tool error when deleting an expense that does not exist", async () => {
    const result = await client.callTool({ name: "delete_expense", arguments: { id: crypto.randomUUID() } });

    expect(result.isError).toBe(true);
    expect(result.content).toEqual([{ type: "text", text: expect.stringContaining("No expense found") }]);
  });

  it.each([
    ["a negative amount", "add_expense", { amount: -5, category: "food", description: "Lunch" }],
    ["more than two decimals", "add_expense", { amount: 1.234, category: "food", description: "Lunch" }],
    ["an unknown category", "add_expense", { amount: 5, category: "pets", description: "Food" }],
    ["a range that ends before it starts", "list_expenses", { from: "2026-12-31", to: "2026-12-01" }],
    ["only one end of the range", "summary_by_category", { from: "2026-12-01" }],
  ])("returns a tool error for %s", async (_case, name, args) => {
    const result = await client.callTool({ name, arguments: args });

    expect(result.isError).toBe(true);
  });
});
