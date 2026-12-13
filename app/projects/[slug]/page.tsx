import fs from "fs";
import path from "path";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProjectBySlug, getAllProjects } from "@/lib/projects";
import { SITE_NAME, SITE_URL, baseOpenGraph, baseTwitter } from "@/lib/site";
import { ZoomableImage } from "@/components/zoomable-image";
import { BACK, DetailTitle, PageTransition } from "@/components/transitions";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllProjects().map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return { title: "Project not found", robots: { index: false } };
  }

  const url = `${SITE_URL}/projects/${project.slug}`;

  return {
    title: project.title,
    description: project.description,
    openGraph: {
      ...baseOpenGraph,
      title: `${project.title} | ${SITE_NAME}`,
      description: project.description,
      url,
    },
    twitter: {
      ...baseTwitter,
      title: `${project.title} | ${SITE_NAME}`,
      description: project.description,
    },
    alternates: {
      canonical: url,
    },
  };
}

function publicFileExists(file: string): boolean {
  return fs.existsSync(path.join(process.cwd(), "public", file));
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const screenshots = project.screenshots.filter(publicFileExists);

  const external = [
    project.liveUrl && { label: "Visit site", href: project.liveUrl },
    project.githubUrl && { label: "Source", href: project.githubUrl },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <PageTransition>
    <article>
      <header>
        <DetailTitle href={`/projects/${project.slug}`}>
          <h1 className="text-title">{project.title}</h1>
        </DetailTitle>
        <p className="mt-3 text-ink-2">{project.description}</p>
        <p className="mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-small text-ink-2">
          <time dateTime={project.date}>{new Date(project.date).getFullYear()}</time>
          {project.tags.slice(0, 3).map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
          {external.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="link first-of-type:ml-auto"
            >
              {item.label} ↗
            </a>
          ))}
        </p>
      </header>

      {publicFileExists(project.image) && (
        <div className="mt-12">
          <ZoomableImage src={project.image} alt={project.title} priority />
        </div>
      )}

      <div className="mt-12 space-y-6 text-ink-2">
        {project.longDescription.split("\n\n").map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      {project.highlights.length > 0 && (
        <section className="mt-16">
          <h2 className="text-ink-2">Highlights</h2>
          <dl className="mt-3 space-y-3">
            {project.highlights.map((highlight) => (
              <div key={highlight.title}>
                <dt className="inline font-medium">
                  {highlight.title}
                  <span className="font-normal text-ink-3">, </span>
                </dt>
                <dd className="inline text-ink-2">
                  {highlight.description.charAt(0).toLowerCase() + highlight.description.slice(1)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {screenshots.length > 0 && (
        <section className="mt-16 space-y-6">
          {screenshots.map((src, index) => (
            <ZoomableImage key={src} src={src} alt={`${project.title}, screenshot ${index + 1}`} />
          ))}
        </section>
      )}

      <p className="mt-16 text-small">
        <Link href="/projects" className="link" transitionTypes={BACK}>
          All projects
        </Link>
      </p>
    </article>
    </PageTransition>
  );
}
