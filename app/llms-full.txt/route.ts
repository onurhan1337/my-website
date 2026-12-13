import { llmsFullTxt } from "@/lib/agents";

export const dynamic = "force-static";

/** Every page of the site as Markdown, in one file. */
export async function GET(): Promise<Response> {
  return new Response(await llmsFullTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
