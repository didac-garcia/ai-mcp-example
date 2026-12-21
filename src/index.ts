#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { dataPath } from "./config.js";
import { ExpenseRepository } from "./repository.js";
import { createSampleExpenses } from "./sample-data.js";
import { createServer } from "./server.js";

// With the stdio transport, stdout carries the JSON-RPC messages of the protocol.
// Anything else written to stdout corrupts them, so all logging goes to stderr (console.error).

const repository = new ExpenseRepository(dataPath);
if (!(await repository.exists())) {
  await repository.replaceAll(createSampleExpenses(new Date()));
  console.error(`Created sample data in ${dataPath}`);
}

const server = createServer({ repository, now: () => new Date() });
await server.connect(new StdioServerTransport());
console.error(`Expenses MCP server running on stdio (data: ${dataPath})`);
