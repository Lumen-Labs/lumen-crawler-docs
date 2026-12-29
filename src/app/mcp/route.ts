import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createDocsMcpServer } from "@/lib/docs-mcp-server";
import { mcpBrowserRedirectResponse } from "@/lib/mcp-browser-redirect";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(req: Request): Promise<Response> {
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  const server = createDocsMcpServer();
  await server.connect(transport);
  return transport.handleRequest(req);
}

function isBrowserDocsRequest(req: Request): boolean {
  const accept = req.headers.get("accept") ?? "";
  if (accept.includes("text/event-stream")) return false;
  if (req.headers.get("rsc") === "1") return true;
  if (req.headers.get("next-router-prefetch")) return true;
  return accept.includes("text/html") || accept.includes("text/x-component");
}

export async function POST(req: Request) {
  return handle(req);
}

export async function GET(req: Request) {
  if (isBrowserDocsRequest(req)) {
    return mcpBrowserRedirectResponse();
  }
  return handle(req);
}

export async function DELETE(req: Request) {
  return handle(req);
}
