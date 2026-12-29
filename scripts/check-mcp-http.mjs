const origin = (process.env.DOCS_ORIGIN ?? "http://127.0.0.1:3000").replace(
  /\/$/,
  "",
);
const mcpUrl = `${origin}/docs/mcp`;
const errors = [];

async function request(path, init = {}) {
  const response = await fetch(path, { redirect: "manual", ...init });
  const body = await response.text();
  return { response, body };
}

function fail(message) {
  errors.push(message);
}

const browserGet = await request(mcpUrl, {
  headers: { Accept: "text/html,application/xhtml+xml" },
});
if (browserGet.response.status === 406) {
  fail("Browser GET /docs/mcp returned 406");
} else if (
  browserGet.response.status !== 307 &&
  browserGet.response.status !== 302
) {
  fail(
    `Browser GET /docs/mcp returned ${browserGet.response.status}, expected a redirect`,
  );
} else {
  const location = browserGet.response.headers.get("location") ?? "";
  if (!location.includes("/docs/v2/docs-mcp")) {
    fail(`Browser GET /docs/mcp redirected to ${location || "(missing Location)"}`);
  }
  if (/localhost/i.test(location) || /:3878(?:\/|$)/.test(location)) {
    fail(`Browser GET /docs/mcp redirected to an internal origin: ${location}`);
  }
}

let rscRedirectUrl = `${mcpUrl}?_rsc=regression`;
let rscRedirect = await request(rscRedirectUrl, {
  headers: {
    Accept: "*/*",
    RSC: "1",
    "Next-Router-Prefetch": "1",
  },
});
for (let hop = 0; hop < 3; hop += 1) {
  if (rscRedirect.response.status === 406) {
    fail("RSC prefetch GET /docs/mcp returned 406");
    break;
  }
  if (
    rscRedirect.response.status !== 307 &&
    rscRedirect.response.status !== 302
  ) {
    break;
  }
  const rscLocation = rscRedirect.response.headers.get("location") ?? "";
  if (/localhost/i.test(rscLocation) || /:3878(?:\/|$)/.test(rscLocation)) {
    fail(
      `RSC prefetch GET /docs/mcp redirected to an internal origin: ${rscLocation}`,
    );
    break;
  }
  if (rscLocation.includes("/docs/v2/docs-mcp")) {
    break;
  }
  rscRedirectUrl = new URL(rscLocation, rscRedirectUrl).href;
  rscRedirect = await request(rscRedirectUrl, {
    headers: {
      Accept: "*/*",
      RSC: "1",
      "Next-Router-Prefetch": "1",
    },
  });
}
if (
  rscRedirect.response.status === 307 ||
  rscRedirect.response.status === 302
) {
  const rscLocation = rscRedirect.response.headers.get("location") ?? "";
  if (!rscLocation.includes("/docs/v2/docs-mcp")) {
    fail(
      `RSC prefetch GET /docs/mcp redirected to ${rscLocation || "(missing Location)"}`,
    );
  }
}

const rscGet = await fetch(`${mcpUrl}?_rsc=regression`, {
  headers: {
    Accept: "*/*",
    RSC: "1",
    "Next-Router-Prefetch": "1",
  },
  redirect: "follow",
});
const rscBody = await rscGet.text();
if (rscGet.status === 406) {
  fail("RSC prefetch GET /docs/mcp returned 406");
} else if (rscBody.includes("Client must accept text/event-stream")) {
  fail("RSC prefetch GET /docs/mcp returned the MCP Accept error");
} else if (rscGet.status !== 200) {
  fail(`RSC prefetch GET /docs/mcp returned ${rscGet.status}`);
}

const mcpGetMissingAccept = await request(mcpUrl);
if (mcpGetMissingAccept.response.status !== 406) {
  fail(
    `MCP GET /docs/mcp without Accept returned ${mcpGetMissingAccept.response.status}, expected 406`,
  );
}

const sseController = new AbortController();
const sseTimer = setTimeout(() => sseController.abort(), 3000);
try {
  const sseResponse = await fetch(mcpUrl, {
    headers: { Accept: "text/event-stream" },
    signal: sseController.signal,
  });
  if (sseResponse.status === 406) {
    fail("MCP GET /docs/mcp with text/event-stream returned 406");
  } else if (sseResponse.status !== 200) {
    fail(`MCP GET /docs/mcp with text/event-stream returned ${sseResponse.status}`);
  } else {
    const contentType = sseResponse.headers.get("content-type") ?? "";
    if (!contentType.includes("text/event-stream")) {
      fail(
        `MCP GET /docs/mcp with text/event-stream had Content-Type ${contentType || "(missing)"}`,
      );
    }
  }
  await sseResponse.body?.cancel();
} catch (error) {
  if (error?.name !== "AbortError") {
    fail(`MCP GET /docs/mcp with text/event-stream failed: ${error.message}`);
  }
} finally {
  clearTimeout(sseTimer);
}

const initialize = await request(mcpUrl, {
  method: "POST",
  headers: {
    Accept: "application/json, text/event-stream",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "docs-mcp-http-check", version: "0.0.0" },
    },
  }),
});
if (initialize.response.status !== 200) {
  fail(`MCP initialize returned ${initialize.response.status}`);
} else {
  try {
    const payload = JSON.parse(initialize.body);
    if (payload?.result?.serverInfo?.name !== "lumen-crawler-docs") {
      fail("MCP initialize did not return the docs server info");
    }
  } catch {
    fail("MCP initialize did not return JSON");
  }
}

const docsPage = await fetch(`${origin}/docs/v2/docs-mcp`, {
  headers: { Accept: "text/html" },
});
if (docsPage.status !== 200) {
  fail(`Human Docs MCP page returned ${docsPage.status}`);
}

if (errors.length) {
  console.error(`Docs MCP HTTP validation failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(
  "Validated browser /docs/mcp redirects, RSC prefetch, MCP GET/POST, and the Docs MCP guide.",
);
