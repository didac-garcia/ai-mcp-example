import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

// The text copy is for clients that do not read structured content.
export function success(structuredContent: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(structuredContent, null, 2) }],
    structuredContent,
  };
}

/** Reports a problem as a normal result with isError, so the model can read the message and correct itself. */
export function failure(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}
