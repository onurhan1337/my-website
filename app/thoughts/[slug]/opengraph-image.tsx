import { getThought, getThoughts } from "@/app/db/thoughts";
import { parseQuote, quoteToPlainText } from "@/lib/quotes";
import { card, clip, shortDate } from "@/lib/og";
import { OG_SIZE } from "@/lib/site";

export const dynamic = "force-static";
export const dynamicParams = false;
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "A note on onurhan.dev";

export async function generateStaticParams() {
  const thoughts = await getThoughts();
  return thoughts.map((thought) => ({ slug: thought.slug }));
}

export default async function OGImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const thought = await getThought(slug);
  if (!thought) return card({ title: "Notes" });

  const { type, title, author, createdAt } = thought.metadata;
  const date = shortDate(createdAt);

  // Quotes show their words and who said them; other notes show their title.
  if (type === "quote") {
    const lines = parseQuote(thought.content)
      .flat()
      .map((line) => line.map((segment) => segment.text).join(""));
    const text = lines.length <= 4 ? lines.join("\n") : clip(quoteToPlainText(thought.content), 150);
    return card({
      title: text,
      subtitle: author ? `— ${author}` : undefined,
      meta: `Note · ${date}`,
      quote: true,
    });
  }

  return card({ title: title ?? "A note", meta: `Note · ${date}` });
}
