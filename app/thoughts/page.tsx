import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, baseOpenGraph, baseTwitter } from "@/lib/site";
import { getThoughts } from "@/app/db/thoughts";
import { Lines } from "@/components/lines";
import { PageTitle } from "@/components/page-title";
import { quoteExcerpt } from "@/lib/quotes";
import { PageTransition } from "@/components/transitions";

const TITLE = "Thoughts";
const DESCRIPTION = "Short notes, some mine, some borrowed.";
const PAGE_URL = `${SITE_URL}/thoughts`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    ...baseOpenGraph,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
    url: PAGE_URL,
  },
  twitter: {
    ...baseTwitter,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
  alternates: {
    canonical: PAGE_URL,
  },
};

export const dynamic = "force-static";

const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

export default async function ThoughtsPage() {
  const thoughts = await getThoughts();

  return (
    <PageTransition>
      <PageTitle
        title="Thoughts"
        description="Short notes. Some mine, some borrowed."
      />
      <Lines
        items={thoughts.map((thought) => ({
          name: thought.metadata.title ?? quoteExcerpt(thought.content, 48),
          note: thought.metadata.author,
          href: `/thoughts/${thought.slug}`,
          when: monthYear.format(new Date(thought.metadata.createdAt)),
          dateTime: thought.metadata.createdAt,
        }))}
      />
    </PageTransition>
  );
}
