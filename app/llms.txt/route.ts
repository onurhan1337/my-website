import { llmsTxt } from "@/lib/agents";

export const dynamic = "force-static";

/** The index for language models, in the llmstxt.org shape. Built from the site's own content. */
export async function GET(): Promise<Response> {
  return new Response(await llmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
