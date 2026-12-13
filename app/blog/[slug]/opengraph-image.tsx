import { getAllBlogPosts, getBlogPost } from "@/app/db/blog";
import { card, clip, shortDate } from "@/lib/og";
import { OG_SIZE } from "@/lib/site";

export const dynamic = "force-static";
export const dynamicParams = false;
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "A post by Onurhan Demir";

export async function generateStaticParams() {
  const posts = await getAllBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export default async function OGImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return card({ title: "Writing" });

  const { title, summary, publishedAt, lang } = post.metadata;
  return card({
    title,
    subtitle: clip(summary, 110),
    meta: `${lang === "tr" ? "Yazı" : "Writing"} · ${shortDate(publishedAt, lang)}`,
  });
}
