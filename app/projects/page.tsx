import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, baseOpenGraph, baseTwitter } from "@/lib/site";
import { Lines } from "@/components/lines";
import { PageTitle } from "@/components/page-title";
import { getAllProjects } from "@/lib/projects";
import { PageTransition } from "@/components/transitions";

const TITLE = "Projects";
const DESCRIPTION = "A few things I have built.";
const PAGE_URL = `${SITE_URL}/projects`;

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

export default function ProjectsPage() {
  const projects = [...getAllProjects()].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <PageTransition>
      <PageTitle title="Projects" description="A few things I have built." />
      <Lines
        items={projects.map((project) => ({
          name: project.title,
          note: project.note,
          href: `/projects/${project.slug}`,
          when: String(new Date(project.date).getFullYear()),
          dateTime: project.date,
        }))}
      />
    </PageTransition>
  );
}
