import { getAllBlogPostsList } from "@/app/db/blog";
import { getThoughts } from "@/app/db/thoughts";
import { getAllProjects } from "@/lib/projects";
import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/** Sitemaps want a plain date; thoughts carry a time without an offset. */
const day = (date: string) => date.slice(0, 10);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, thoughts] = await Promise.all([
    getAllBlogPostsList(),
    getThoughts(),
  ]);

  const routes = [
    { path: "", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/blog", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/thoughts", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/work", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/projects", priority: 0.8, changeFrequency: "monthly" as const },
  ].map((route) => ({
    url: `${SITE_URL}${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const blog = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: day(post.metadata.modifiedAt || post.metadata.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const notes = thoughts.map((thought) => ({
    url: `${SITE_URL}/thoughts/${thought.slug}`,
    lastModified: day(thought.metadata.createdAt),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  const projects = getAllProjects().map((project) => ({
    url: `${SITE_URL}/projects/${project.slug}`,
    lastModified: day(project.date),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  return [...routes, ...blog, ...notes, ...projects];
}
