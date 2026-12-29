import {
  generatePublishedV2Params,
  getOpenAPIPreload,
  getPublishedV2Page,
  sourceV2,
} from "@/lib/source";
import {
  DocsPage,
  DocsBody,
  DocsDescription,
  DocsTitle,
  EditOnGitHub,
  PageLastUpdate,
} from "fumadocs-ui/layouts/docs/page";
import { notFound } from "next/navigation";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { getMDXComponents, OpenAPIPage } from "@/mdx-components";
import type { OpenAPIPageProps } from "fumadocs-openapi/ui";
import { LlmsPointer } from "@/components/agent-note";
import { absoluteDocsUrl, markdownDocsUrl } from "@/lib/site";

export default async function Page(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;
  const page = getPublishedV2Page(params.slug);
  if (!page) notFound();

  const MDXContent = page.data.body;
  const openapiPreload = await getOpenAPIPreload();

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <LlmsPointer />
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDXContent
          components={getMDXComponents({
            a: createRelativeLink(sourceV2, page),
            APIPage: async (apiPageProps: Record<string, unknown>) => (
              <OpenAPIPage
                {...(apiPageProps as OpenAPIPageProps)}
                {...openapiPreload}
              />
            ),
            OpenAPIPage: async (apiPageProps: Record<string, unknown>) => (
              <OpenAPIPage
                {...(apiPageProps as OpenAPIPageProps)}
                {...openapiPreload}
              />
            ),
          })}
        />
      </DocsBody>
      <EditOnGitHub
        href={`https://github.com/Lumen-Labs/lumen-crawler-docs/blob/main/content/v2/${page.path}`}
      />
      {page.data.lastModified ? (
        <PageLastUpdate date={page.data.lastModified} />
      ) : null}
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return generatePublishedV2Params();
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;
  const page = getPublishedV2Page(params.slug);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      canonical: absoluteDocsUrl(page.url),
      types: {
        "text/markdown": markdownDocsUrl(page.url),
      },
    },
    openGraph: {
      title: page.data.title,
      description: page.data.description,
      url: absoluteDocsUrl(page.url),
      type: "article",
    },
  };
}
