export const MCP_BROWSER_REDIRECT_PATH = "/docs/v2/docs-mcp";

export function mcpBrowserRedirectResponse(): Response {
  return new Response(null, {
    status: 307,
    headers: {
      Location: MCP_BROWSER_REDIRECT_PATH,
    },
  });
}
