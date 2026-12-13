import { getAllBlogPostsList } from "@/app/db/blog";
import { getThoughts } from "@/app/db/thoughts";
import { quoteExcerpt } from "@/lib/quotes";
import { AUTHOR, EMAIL, SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/*
  Everything new, as it lands: posts and notes in one feed, newest first.
  Items carry a summary, not the page; readers follow the link for the rest.
*/

interface Item {
  title: string;
  url: string;
  date: string;
  summary: string;
  lang: "en" | "tr";
  category: string;
}

function cdata(value: string): string {
  return `<![CDATA[${value.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function isTurkish(text: string): boolean {
  return /[çğıöşüÇĞİÖŞÜ]/.test(text);
}

export async function GET() {
  const [posts, thoughts] = await Promise.all([getAllBlogPostsList(), getThoughts()]);

  const items: Item[] = [
    ...posts.map((post) => ({
      title: post.metadata.title,
      url: `${SITE_URL}/blog/${post.slug}`,
      date: post.metadata.publishedAt,
      summary: post.metadata.summary,
      lang: post.metadata.lang ?? "en",
      category: "Writing",
    })),
    ...thoughts.map((thought) => {
      const summary = quoteExcerpt(thought.content, 280);
      return {
        title: thought.metadata.title ?? quoteExcerpt(thought.content, 60),
        url: `${SITE_URL}/thoughts/${thought.slug}`,
        date: thought.metadata.createdAt,
        summary: thought.metadata.author ? `${summary} — ${thought.metadata.author}` : summary,
        lang: isTurkish(summary) ? ("tr" as const) : ("en" as const),
        category: "Notes",
      };
    }),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  const body = items
    .map(
      (item) => `
    <item>
      <title>${cdata(item.title)}</title>
      <link>${item.url}</link>
      <guid isPermaLink="true">${item.url}</guid>
      <description>${cdata(item.summary)}</description>
      <category>${item.category}</category>
      <pubDate>${new Date(item.date).toUTCString()}</pubDate>
      <dc:creator>${cdata(AUTHOR)}</dc:creator>
      <dc:language>${item.lang === "tr" ? "tr-tr" : "en-us"}</dc:language>
    </item>`
    )
    .join("");

  const rss = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${cdata(AUTHOR)}</title>
    <link>${SITE_URL}</link>
    <description>${cdata(SITE_DESCRIPTION)}</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <managingEditor>${EMAIL} (${AUTHOR})</managingEditor>
    <webMaster>${EMAIL} (${AUTHOR})</webMaster>
    <copyright>© ${new Date().getFullYear()} ${AUTHOR}</copyright>
    <image>
      <url>${SITE_URL}/opengraph-image</url>
      <title>${AUTHOR}</title>
      <link>${SITE_URL}</link>
    </image>${body}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
