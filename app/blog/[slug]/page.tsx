import type { Metadata } from "next";
import { notFound } from "next/navigation";

import Link from "next/link";
import {
  getBlogPost,
  getAllBlogPosts,
  getBlogNeighbours,
} from "@/app/db/blog";
import { CustomMDX } from "@/components/mdx";
import { CopyMarkdown } from "@/components/copy-markdown";
import TableOfContents from "@/components/table-of-contents";
import { extractHeadings, formatDate } from "@/lib/utils";
import {
  AUTHOR,
  PERSON_REF,
  SITE_URL,
  WEBSITE_ID,
  baseOpenGraph,
  baseTwitter,
  jsonLd,
  ogImage,
} from "@/lib/site";
import { SharedTitle } from "@/components/shared-title";
import { BACK, DetailTitle, FORWARD, PageTransition } from "@/components/transitions";

export const dynamic = "force-static";
export const dynamicParams = false;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const posts = await getAllBlogPosts();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata | undefined> {
  const { slug } = await params;
  const blog = await getBlogPost(slug);

  if (!blog) {
    return;
  }

  const {
    title,
    publishedAt: publishedTime,
    modifiedAt: modifiedTime,
    summary: description,
    lang,
  } = blog.metadata;

  const blogUrl = `${SITE_URL}/blog/${blog.slug}`;
  const images = [ogImage(`/blog/${blog.slug}/opengraph-image`, title)];

  return {
    title,
    description,
    openGraph: {
      ...baseOpenGraph,
      title,
      description,
      type: "article",
      publishedTime,
      ...(modifiedTime && { modifiedTime }),
      authors: [AUTHOR],
      url: blogUrl,
      locale: lang === "tr" ? "tr_TR" : "en_US",
      images,
    },
    twitter: {
      ...baseTwitter,
      title,
      description,
      images,
    },
    alternates: {
      canonical: blogUrl,
      types: { "text/markdown": `${blogUrl}.md` },
    },
  };
}

export default async function BlogDetailPage({ params }: Props) {
  const { slug } = await params;
  const blog = await getBlogPost(slug);

  if (!blog) {
    notFound();
  }

  const { newer, older } = await getBlogNeighbours(slug);

  const headings = extractHeadings(blog.content);
  const modifiedAt = blog.metadata.modifiedAt;
  const updated = Boolean(modifiedAt && modifiedAt !== blog.metadata.publishedAt);
  const lang = blog.metadata.lang ?? "en";
  const blogUrl = `${SITE_URL}/blog/${blog.slug}`;
  const keywords = blog.metadata.keywords ?? [];

  const blogPostJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${blogUrl}#article`,
    headline: blog.metadata.title,
    datePublished: blog.metadata.publishedAt,
    ...(modifiedAt && { dateModified: modifiedAt }),
    description: blog.metadata.summary,
    image: blog.metadata.image
      ? `${SITE_URL}${blog.metadata.image}`
      : `${SITE_URL}/blog/${blog.slug}/opengraph-image`,
    url: blogUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": blogUrl,
    },
    isPartOf: { "@id": WEBSITE_ID },
    author: PERSON_REF,
    publisher: PERSON_REF,
    inLanguage: lang === "tr" ? "tr-TR" : "en-US",
    ...(keywords.length > 0 && { keywords: keywords.join(", ") }),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${SITE_URL}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: blog.metadata.title,
        item: blogUrl,
      },
    ],
  };

  return (
    <PageTransition>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(blogPostJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd) }}
      />
      <header className="mb-14" lang={lang}>
        <DetailTitle href={`/blog/${blog.slug}`}>
          <h1 className="text-title">{blog.metadata.title}</h1>
        </DetailTitle>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-small">
        <p className="text-ink-2">
          <time dateTime={blog.metadata.publishedAt}>
            {formatDate(blog.metadata.publishedAt)}
          </time>
          <span className="mx-2">·</span>
          <span>{blog.readingTime} min read</span>
          {updated && (
            <>
              <span className="mx-2">·</span>
              <span>
                Updated <time dateTime={modifiedAt}>{formatDate(modifiedAt!)}</time>
              </span>
            </>
          )}
        </p>
        <p className="flex gap-4" lang="en">
          <CopyMarkdown path={`/blog/${blog.slug}`} />
        </p>
        </div>
      </header>

      <div className="article-frame">
        <TableOfContents headings={headings} label={lang === "tr" ? "Bu sayfada" : "On this page"} />
        <article className="prose" lang={lang}>
          <CustomMDX source={blog.content} />
        </article>
      </div>

      {(newer || older) && (
        <nav aria-label="More writing" className="mt-24 rule pt-6">
          <ul className="lines">
            {[
              newer && { post: newer, label: "Newer" },
              older && { post: older, label: "Older" },
            ]
              .filter((item): item is { post: NonNullable<typeof newer>; label: string } => Boolean(item))
              .map(({ post, label }) => (
                <li key={post.slug}>
                  <div className="row">
                    <Link href={`/blog/${post.slug}`} transitionTypes={label === "Older" ? FORWARD : BACK}>
                      <SharedTitle href={`/blog/${post.slug}`}>
                        <span className="name">{post.metadata.title}</span>
                      </SharedTitle>
                    </Link>
                    <span className="when">{label}</span>
                  </div>
                </li>
              ))}
          </ul>
          <p className="mt-6 text-small">
            <Link href="/blog" className="link" transitionTypes={BACK}>
              All writing
            </Link>
          </p>
        </nav>
      )}
    </PageTransition>
  );
}
