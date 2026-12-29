import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";

const helperUrl = pathToFileURL(
  path.join(process.cwd(), "src", "lib", "mcp-browser-redirect.ts"),
).href;
const { MCP_BROWSER_REDIRECT_PATH, mcpBrowserRedirectResponse } = await import(
  helperUrl
);

const errors = [];
const request = new Request("https://localhost:3878/docs/mcp", {
  headers: {
    Accept: "text/html",
    Host: "localhost:3878",
  },
});

if (new URL(request.url).host !== "localhost:3878") {
  errors.push(`Test request URL host was ${new URL(request.url).host}`);
}

const response = mcpBrowserRedirectResponse();
const location = response.headers.get("Location") ?? "";

if (response.status !== 307) {
  errors.push(`Browser MCP redirect status was ${response.status}, expected 307`);
}
if (location !== MCP_BROWSER_REDIRECT_PATH) {
  errors.push(
    `Browser MCP redirect Location was ${location || "(missing)"}, expected ${MCP_BROWSER_REDIRECT_PATH}`,
  );
}
if (/localhost/i.test(location) || location.includes("3878")) {
  errors.push(
    `Browser MCP redirect Location must not use the tunnel origin: ${location}`,
  );
}
if (!location.startsWith("/docs/")) {
  errors.push(
    `Browser MCP redirect Location must stay on the docs basePath: ${location}`,
  );
}

const redirectSources = [
  "src/app/mcp/route.ts",
  "src/lib/mcp-browser-redirect.ts",
].map((file) => readFileSync(path.join(process.cwd(), file), "utf8"));
for (const source of redirectSources) {
  if (/\breq\.url\b|\brequest\.url\b/.test(source)) {
    errors.push("Docs MCP browser redirect must not derive Location from req.url");
  }
  if (/headers\.get\(\s*["']host["']\s*\)/i.test(source)) {
    errors.push("Docs MCP browser redirect must not derive Location from the Host header");
  }
}

if (errors.length) {
  console.error(`Docs MCP redirect validation failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(
  "Validated browser /docs/mcp redirect Location is relative and ignores localhost:3878.",
);
