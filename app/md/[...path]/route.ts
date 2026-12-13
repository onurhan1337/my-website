import { markdownFor, markdownPaths } from "@/lib/agents";

/*
  Markdown twins of every page, built at export time. In production the
  build also copies them next to their pages (`/blog/kevi-app.md`); here
  they live under /md/ so the dev server can serve them too.
*/

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await markdownPaths()).map((path) => ({ path }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  const { path } = await params;
  const body = await markdownFor(path);
  if (body === null) return new Response("Not found", { status: 404 });
  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
