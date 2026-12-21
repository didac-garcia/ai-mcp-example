import { fileURLToPath } from "node:url";

// Resolved from this file, not from the working directory: MCP clients start the server from any folder.
const DEFAULT_DATA_PATH = fileURLToPath(new URL("../data/expenses.json", import.meta.url));

export const dataPath = process.env["EXPENSES_DATA_PATH"] ?? DEFAULT_DATA_PATH;
