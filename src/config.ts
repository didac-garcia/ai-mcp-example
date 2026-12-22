import { fileURLToPath } from "node:url";

// Resolved from this file, not from the working directory: MCP clients start the server from any folder.
export const dataPath = fileURLToPath(new URL("../data/expenses.json", import.meta.url));
