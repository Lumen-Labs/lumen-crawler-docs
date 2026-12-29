"use client";

import { createOpenAPIPage } from "fumadocs-openapi/ui";
import type { AuthProvider } from "fumadocs-openapi/playground";

const bearerAuthProvider: AuthProvider = {
  on: ({ scheme }) =>
    scheme.type === "http" && scheme.scheme?.toLowerCase() === "bearer",
  onRequest(data, value, { scheme }) {
    const token = typeof value === "string" ? value : "";
    const prefix =
      scheme.type === "http" && scheme.scheme
        ? `${scheme.scheme[0].toUpperCase()}${scheme.scheme.slice(1)}`
        : "Bearer";
    data.header.Authorization = token.includes(" ")
      ? token
      : `${prefix} ${token || "<token>"}`;
  },
};

export const OpenAPIPage = createOpenAPIPage({
  playground: {
    authProviders: [bearerAuthProvider],
  },
});
