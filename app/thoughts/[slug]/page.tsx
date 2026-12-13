import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getThought, getThoughts } from "@/app/db/thoughts";
import { CopyLink } from "@/components/copy-link";
import { CustomMDX } from "@/components/mdx";
import { QuoteText } from "@/components/quote-text";
import {
  parseQuote,
  quoteExcerpt,
  quoteScale,
  quoteToPlainText,
} from "@/lib/quotes";
import {
  AUTHOR,
  PERSON_REF,
  SITE_URL,
  baseOpenGraph,
  baseTwitter,
  jsonLd,
  ogImage,
} from "@/lib/site";
import { BACK, DetailTitle, PageTransition } from "@/components/transitions";

/** One measure per length, so a quote fills its column instead of wrapping. */
const QUOTE_TYPE = {
  xl: "tracking-[-0.02em] text-[clamp(1.5rem,4.4vw,2rem)] leading-[1.2] text-balance",
  lg: "tracking-[-0.015em] text-[clamp(1.375rem,3.6vw,1.625rem)] leading-[1.26] text-balance",
  md: "tracking-[-0.01em] text-[clamp(1.125rem,2.6vw,1.25rem)] leading-[1.45]",
} as const;

export const dynamic = "force-static";
export const dynamicParams = false;

const BASE_URL = SITE_URL;
const ME = AUTHOR;

/** createdAt is written in Ankara time, without an offset. */
function withOffset(createdAt: string): string {
  return `${createdAt}:00+03:00`;
}

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const thoughts = await getThoughts();
  return thoughts.map((thought) => ({ slug: thought.slug }));
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata | undefined> {
  const { slug } = await params;
  const thought = await getThought(slug);
  if (!thought) return;

  const { type, author } = thought.metadata;
  const title = thought.metadata.title ?? quoteExcerpt(thought.content, 60);
  const description = quoteExcerpt(thought.content, 200);
  const url = `${BASE_URL}/thoughts/${thought.slug}`;
  const turkish = /[çğıöşüÇĞİÖŞÜ]/.test(`${title} ${thought.content}`);
  const alt =
    type === "quote"
      ? `“${quoteExcerpt(thought.content, 100)}”, ${author ?? ME}`
      : title;
  const images = [ogImage(`/thoughts/${thought.slug}/opengraph-image`, alt)];

  return {
    title,
    description,
    openGraph: {
      ...baseOpenGraph,
      title,
      description,
      type: "article",
      publishedTime: withOffset(thought.metadata.createdAt),
      authors: [author ?? ME],
      url,
      locale: turkish ? "tr_TR" : "en_US",
      images,
    },
    twitter: {
      ...baseTwitter,
      title,
      description,
      images,
    },
    alternates: {
      canonical: url,
    },
  };
}

function formatDate(createdAt: string): string {
  return new Date(createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default async function ThoughtPage({ params }: Props) {
  const { slug } = await params;
  const thought = await getThought(slug);

  if (!thought) {
    notFound();
  }

  const { type, title, author, source, createdAt } = thought.metadata;
  const url = `${BASE_URL}/thoughts/${thought.slug}`;
  const isQuote = type === "quote";
  const borrowed = author && author !== ME;

  const structuredData = isQuote
    ? {
        "@context": "https://schema.org",
        "@type": "Quotation",
        text: quoteToPlainText(thought.content),
        url,
        datePublished: withOffset(createdAt),
        creator: borrowed ? { "@type": "Person", name: author } : PERSON_REF,
        ...(source && { isBasedOn: source }),
      }
    : {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: title ?? quoteExcerpt(thought.content, 60),
        url,
        datePublished: withOffset(createdAt),
        author: PERSON_REF,
        publisher: PERSON_REF,
        image: `${BASE_URL}/thoughts/${thought.slug}/opengraph-image`,
      };

  return (
    <PageTransition>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />

      <article lang={/[çğıöşüÇĞİÖŞÜ]/.test(thought.content) ? "tr" : undefined}>
        <header className="mb-12">
          <DetailTitle href={`/thoughts/${thought.slug}`}>
            <h1 className="font-medium">
              {title ?? quoteExcerpt(thought.content, 60)}
            </h1>
          </DetailTitle>
          <p className="mt-1 text-ink-2">
            {borrowed ? (
              <>
                {source ? (
                  <a
                    href={source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-ink-3 decoration-1 underline-offset-[3px] transition-colors hover:text-ink hover:decoration-ink"
                  >
                    {author}
                  </a>
                ) : (
                  author
                )}
                <span className="mx-2">·</span>
              </>
            ) : null}
            <time dateTime={createdAt}>{formatDate(createdAt)}</time>
          </p>
        </header>

        {isQuote ? (
          <QuoteText
            stanzas={parseQuote(thought.content)}
            className="gap-7"
            stanzaClassName={QUOTE_TYPE[quoteScale(thought.content)]}
          />
        ) : (
          <div className="prose">
            <CustomMDX source={thought.content} />
          </div>
        )}

        <footer className="mt-20 flex items-baseline justify-between rule pt-5 text-small">
          <Link href="/thoughts" className="link" transitionTypes={BACK}>
            All thoughts
          </Link>
          <CopyLink url={url} />
        </footer>
      </article>
    </PageTransition>
  );
}
