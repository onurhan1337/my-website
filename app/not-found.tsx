import type { Metadata } from "next";
import Link from "next/link";
import { getAllBlogPostsList } from "@/app/db/blog";
import { getThoughts } from "@/app/db/thoughts";
import { ClosestPage, type Candidate } from "@/components/closest-page";
import { getAllProjects } from "@/lib/projects";
import { BACK, PageTransition } from "@/components/transitions";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  const [posts, thoughts] = await Promise.all([getAllBlogPostsList(), getThoughts()]);

  // Everything a mistyped address could have meant, built with the site.
  const candidates: Candidate[] = [
    { title: "Home", href: "/", kind: "Page" },
    { title: "Writing", href: "/blog", kind: "Page" },
    { title: "Thoughts", href: "/thoughts", kind: "Page" },
    { title: "Work", href: "/work", kind: "Page" },
    { title: "Projects", href: "/projects", kind: "Page" },
    ...posts.map((post) => ({
      title: post.metadata.title,
      href: `/blog/${post.slug}`,
      kind: "Writing",
    })),
    ...thoughts.map((thought) => ({
      title: thought.metadata.title ?? thought.slug,
      href: `/thoughts/${thought.slug}`,
      kind: "Thought",
    })),
    ...getAllProjects().map((project) => ({
      title: project.title,
      href: `/projects/${project.slug}`,
      kind: "Project",
    })),
  ];

  return (
    <PageTransition>
      <div>
      <h1 className="text-title">Page not found</h1>
      <ClosestPage candidates={candidates} />
      <p className="mt-10 text-small">
        <Link href="/" className="link" transitionTypes={BACK}>
          Home
        </Link>
      </p>
      </div>
    </PageTransition>
  );
}
