/*
  The site, as text for agents.

  Every page has a Markdown twin (`/blog/kevi-app.md`, `/index.md`, …), the
  site has an index for language models (`/llms.txt`) and a single file with
  everything in it (`/llms-full.txt`). All of it is built from the same
  content the HTML is built from, so it can't drift.

  MDX components don't mean anything outside the page, so they're rewritten:
  callouts become quotes, pros and cons become lists, link cards become
  links, tables become tables, and interactive figures say they're there.
*/

import { getAllBlogPosts, getAllBlogPostsList } from "@/app/db/blog";
import { getThoughts } from "@/app/db/thoughts";
import { elsewhere, EMAIL, software, work } from "@/lib/home";
import { getAllProjects } from "@/lib/projects";
import { quoteExcerpt } from "@/lib/quotes";

export const SITE = "https://onurhan.dev";

export const SUMMARY =
  "Developer Advocate and Frontend Developer at ikas, in Ankara. Helps developers build apps and themes on ikas. Writes about frontend engineering, e-commerce and how agents read product data.";

/* ── MDX → Markdown ─────────────────────────────────────────────────────── */

interface Tag {
  name: string;
  props: Record<string, unknown>;
  children: string;
  end: number;
}

/** Read one JSX element starting at `start` ("<Name …/>" or "<Name …>…</Name>"). */
function readTag(source: string, start: number): Tag | null {
  const nameMatch = /^<([A-Z][A-Za-z0-9]*)/.exec(source.slice(start));
  if (!nameMatch) return null;
  const name = nameMatch[1];
  let index = start + nameMatch[0].length;
  const props: Record<string, unknown> = {};

  while (index < source.length) {
    while (/\s/.test(source[index])) index++;
    if (source.startsWith("/>", index)) {
      return { name, props, children: "", end: index + 2 };
    }
    if (source[index] === ">") {
      const close = source.indexOf(`</${name}>`, index);
      if (close === -1) return null;
      return { name, props, children: source.slice(index + 1, close), end: close + name.length + 3 };
    }
    const attr = /^([A-Za-z_][\w-]*)/.exec(source.slice(index));
    if (!attr) return null;
    index += attr[0].length;
    if (source[index] !== "=") {
      props[attr[1]] = true;
      continue;
    }
    index++;
    const quote = source[index];
    if (quote === '"' || quote === "'") {
      const close = source.indexOf(quote, index + 1);
      props[attr[1]] = source.slice(index + 1, close);
      index = close + 1;
    } else if (quote === "{") {
      let depth = 0;
      let cursor = index;
      let inString: string | null = null;
      for (; cursor < source.length; cursor++) {
        const char = source[cursor];
        if (inString) {
          if (char === "\\") cursor++;
          else if (char === inString) inString = null;
          continue;
        }
        if (char === '"' || char === "'" || char === "`") inString = char;
        else if (char === "{") depth++;
        else if (char === "}" && --depth === 0) break;
      }
      const expression = source.slice(index + 1, cursor);
      try {
        // The site's own content, evaluated at build time only.
        props[attr[1]] = new Function(`return (${expression});`)();
      } catch {
        props[attr[1]] = undefined;
      }
      index = cursor + 1;
    } else {
      return null;
    }
  }
  return null;
}

function list(title: unknown, items: unknown): string {
  const rows = Array.isArray(items) ? items.map((item) => `- ${String(item)}`) : [];
  return [title ? `**${String(title)}**\n` : "", ...rows].filter(Boolean).join("\n");
}

function table(data: unknown): string {
  const value = data as { headers?: string[]; rows?: string[][] } | undefined;
  if (!value?.headers) return "";
  const head = `| ${value.headers.join(" | ")} |`;
  const rule = `| ${value.headers.map(() => "---").join(" | ")} |`;
  const body = (value.rows ?? []).map((row) => `| ${row.join(" | ")} |`);
  return [head, rule, ...body].join("\n");
}

function renderTag(tag: Tag): string {
  const { name, props, children } = tag;
  switch (name) {
    case "Callout":
      return children
        .trim()
        .split("\n")
        .map((line) => `> ${line.trim()}`)
        .join("\n");
    case "ProsCard":
      return list(props.title, props.pros);
    case "ConsCard":
      return list(props.title, props.cons);
    case "LinkCardList": {
      const cards = Array.isArray(props.cards) ? (props.cards as { title: string; link: string }[]) : [];
      return cards.map((card) => `- [${card.title}](${card.link})`).join("\n");
    }
    case "LinkCard":
      return `[${String(props.title)}](${String(props.link)})`;
    case "Table":
      return table(props.data);
    case "Image":
      return `![${String(props.alt ?? "")}](${SITE}${String(props.src ?? "")})`;
    case "ApiRequest": {
      const headers = (props.headers ?? {}) as Record<string, string>;
      const response = props.response as { status?: number; body?: unknown } | undefined;
      const request = [
        `${String(props.method ?? "GET")} ${String(props.url ?? "")}`,
        ...Object.entries(headers).map(([key, value]) => `${key}: ${value}`),
        ...(props.body ? ["", String(props.body)] : []),
      ].join("\n");
      return [
        props.description ? String(props.description) : "",
        "```http\n" + request + "\n```",
        response
          ? `Response ${response.status ?? ""}:\n\n` + "```json\n" + JSON.stringify(response.body, null, 2) + "\n```"
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    case "ProcessSteps":
    case "FlowSteps": {
      const steps = Array.isArray(props.steps)
        ? (props.steps as { title?: string; label?: string; description?: string; code?: string }[])
        : [];
      return steps
        .map((step, index) =>
          [
            `${index + 1}. **${step.title ?? step.label ?? ""}**: ${step.description ?? ""}`,
            step.code ? "\n   ```\n" + step.code.split("\n").map((line) => `   ${line}`).join("\n") + "\n   ```" : "",
          ].join("")
        )
        .join("\n");
    }
    case "DocsExplorer": {
      const docs = Array.isArray(props.docs) ? (props.docs as { name: string; url: string; path?: string }[]) : [];
      const quick = Array.isArray(props.quickStart) ? (props.quickStart as string[]) : [];
      return [
        props.url ? `Live: ${String(props.url)}` : "",
        quick.length ? "Quick start:\n\n" + quick.map((step, index) => `${index + 1}. ${step}`).join("\n") : "",
        docs.length ? "Docs:\n\n" + docs.map((doc) => `- [${doc.name}](${doc.url})`).join("\n") : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    case "BuyMeACoffee":
      return "";
    case "CodeFile":
      return children;
    default:
      return `_(Interactive figure, ${name}: it runs on the web page.)_`;
  }
}

/** Turn a post's MDX into Markdown, leaving fenced code untouched. */
export function mdxToMarkdown(source: string): string {
  return source
    .split(/(```[\s\S]*?```)/g)
    .map((part) => {
      if (part.startsWith("```")) return part;
      let out = "";
      let index = 0;
      while (index < part.length) {
        const next = part.slice(index).search(/<[A-Z]/);
        if (next === -1) {
          out += part.slice(index);
          break;
        }
        out += part.slice(index, index + next);
        const tag = readTag(part, index + next);
        if (!tag) {
          out += part[index + next];
          index += next + 1;
          continue;
        }
        out += renderTag(tag);
        index = tag.end;
      }
      return out;
    })
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ── Pages as Markdown ──────────────────────────────────────────────────── */

function header(title: string, url: string, meta: string[]): string {
  return [`# ${title}`, "", ...meta.map((line) => `${line}  `), `Web: ${url}`, ""].join("\n");
}

export async function postMarkdown(slug: string): Promise<string | null> {
  const posts = await getAllBlogPosts();
  const post = posts.find((item) => item.slug === slug);
  if (!post) return null;
  const { title, publishedAt, modifiedAt, summary, lang } = post.metadata;
  return [
    header(title, `${SITE}/blog/${slug}`, [
      `By Onurhan Demir, ${publishedAt}${modifiedAt && modifiedAt !== publishedAt ? ` (updated ${modifiedAt})` : ""}`,
      `Language: ${lang === "tr" ? "Turkish" : "English"}`,
    ]),
    `> ${summary}`,
    "",
    mdxToMarkdown(post.content),
    "",
  ].join("\n");
}

export async function thoughtMarkdown(slug: string): Promise<string | null> {
  const thoughts = await getThoughts();
  const thought = thoughts.find((item) => item.slug === slug);
  if (!thought) return null;
  const { title, author, source, createdAt, type } = thought.metadata;
  const body =
    type === "quote"
      ? thought.content
          .trim()
          .split("\n")
          .map((line) => (line.trim() ? `> ${line}` : ">"))
          .join("\n")
      : mdxToMarkdown(thought.content);
  return [
    header(title ?? quoteExcerpt(thought.content, 60), `${SITE}/thoughts/${slug}`, [
      `${author ?? "Onurhan Demir"}, ${createdAt.slice(0, 10)}`,
      ...(source ? [`Source: ${source}`] : []),
    ]),
    body,
    "",
  ].join("\n");
}

export function projectMarkdown(slug: string): string | null {
  const project = getAllProjects().find((item) => item.slug === slug);
  if (!project) return null;
  return [
    header(project.title, `${SITE}/projects/${slug}`, [
      `${project.date.slice(0, 4)} · ${project.tags.join(", ")}`,
      ...(project.liveUrl ? [`Live: ${project.liveUrl}`] : []),
      ...(project.githubUrl ? [`Source: ${project.githubUrl}`] : []),
    ]),
    `> ${project.description}`,
    "",
    project.longDescription,
    "",
    "## Highlights",
    "",
    ...project.highlights.map((item) => `- **${item.title}**: ${item.description}`),
    "",
  ].join("\n");
}

function lineMarkdown(line: { name: string; note?: string; href: string; when?: string }): string {
  const href = line.href.startsWith("/") ? `${SITE}${line.href}` : line.href.startsWith("#") ? `${SITE}/${line.href}` : line.href;
  return `- [${line.name}](${href})${line.note ? `, ${line.note}` : ""}${line.when ? ` (${line.when})` : ""}`;
}

export async function homeMarkdown(): Promise<string> {
  const [posts, thoughts] = await Promise.all([getAllBlogPostsList(), getThoughts()]);
  return [
    header("Onurhan Demir", SITE, ["Ankara, Turkey"]),
    SUMMARY,
    "",
    "## Work",
    "",
    ...work.flatMap((line) => [lineMarkdown(line), ...(line.made ?? []).map((child) => `  ${lineMarkdown(child)}`)]),
    "",
    "## Software",
    "",
    ...software.map(lineMarkdown),
    "",
    "## Writing",
    "",
    ...posts.map((post) => `- [${post.metadata.title}](${SITE}/blog/${post.slug}.md), ${post.metadata.publishedAt}`),
    "",
    "## Notes",
    "",
    ...thoughts.map(
      (note) =>
        `- [${note.metadata.title ?? quoteExcerpt(note.content, 48)}](${SITE}/thoughts/${note.slug}.md), ${note.metadata.createdAt.slice(0, 10)}`
    ),
    "",
    "## Elsewhere",
    "",
    ...elsewhere.map(lineMarkdown),
    `- Email: ${EMAIL}`,
    `- RSS: ${SITE}/feed.xml`,
    "",
  ].join("\n");
}

/* ── The paths that have a Markdown twin ────────────────────────────────── */

export async function markdownPaths(): Promise<string[][]> {
  const [posts, thoughts] = await Promise.all([getAllBlogPostsList(), getThoughts()]);
  return [
    ["index.md"],
    ...posts.map((post) => ["blog", `${post.slug}.md`]),
    ...thoughts.map((thought) => ["thoughts", `${thought.slug}.md`]),
    ...getAllProjects().map((project) => ["projects", `${project.slug}.md`]),
  ];
}

export async function markdownFor(path: string[]): Promise<string | null> {
  const [first, second] = path;
  if (path.length === 1 && first === "index.md") return homeMarkdown();
  if (path.length !== 2 || !second?.endsWith(".md")) return null;
  const slug = second.slice(0, -3);
  if (first === "blog") return postMarkdown(slug);
  if (first === "thoughts") return thoughtMarkdown(slug);
  if (first === "projects") return projectMarkdown(slug);
  return null;
}

/* ── llms.txt and llms-full.txt ─────────────────────────────────────────── */

export async function llmsTxt(): Promise<string> {
  const [posts, thoughts] = await Promise.all([getAllBlogPostsList(), getThoughts()]);
  const projects = getAllProjects();

  return [
    "# Onurhan Demir",
    "",
    `> ${SUMMARY}`,
    "",
    "Every page on this site has a Markdown version: add `.md` to its path (the home page is `/index.md`), or request the page with `Accept: text/markdown`. Everything at once is in `/llms-full.txt`. Some posts and notes are in Turkish; each one says which language it's in.",
    "",
    "Content is the author's. Quote it with attribution and a link.",
    "",
    "## Writing",
    "",
    ...posts.map(
      (post) =>
        `- [${post.metadata.title}](${SITE}/blog/${post.slug}.md): ${post.metadata.summary}${post.metadata.lang === "tr" ? " (Turkish)" : ""}`
    ),
    "",
    "## Notes",
    "",
    ...thoughts.map((note) => {
      const title = note.metadata.title ?? quoteExcerpt(note.content, 48);
      const by = note.metadata.author ? `, quoting ${note.metadata.author}` : "";
      return `- [${title}](${SITE}/thoughts/${note.slug}.md): ${note.metadata.type}${by}`;
    }),
    "",
    "## Projects",
    "",
    ...projects.map((project) => `- [${project.title}](${SITE}/projects/${project.slug}.md): ${project.description}`),
    "",
    "## About",
    "",
    `- [Home](${SITE}/index.md): who he is, work, software, writing, and where to find him`,
    `- Email: ${EMAIL}`,
    "- GitHub: https://github.com/onurhan1337",
    "- X: https://x.com/onurhan1337",
    "",
    "## Building on ikas",
    "",
    "- [ikas Builders](https://builders.ikas.com): the developer portal, one place for themes, apps, the Admin API and ikas AI",
    "- [ikas Builders for agents](https://builders.ikas.com/llms.txt): its docs index; every page also comes as Markdown with `.md` appended",
    "- [ikas Studio docs](https://builders.ikas.com/docs/ikas-studio): building themes in ikas Studio (in Turkish)",
    "- [App development](https://builders.ikas.com/docs/app-development): apps that run on the ikas Admin Panel (in Turkish)",
    "",
    "## Optional",
    "",
    `- [Everything in one file](${SITE}/llms-full.txt)`,
    `- [Sitemap](${SITE}/sitemap.xml)`,
    `- [RSS](${SITE}/feed.xml)`,
    "",
  ].join("\n");
}

export async function llmsFullTxt(): Promise<string> {
  const [posts, thoughts] = await Promise.all([getAllBlogPostsList(), getThoughts()]);
  const parts = [await homeMarkdown()];
  for (const post of posts) parts.push((await postMarkdown(post.slug)) ?? "");
  for (const thought of thoughts) parts.push((await thoughtMarkdown(thought.slug)) ?? "");
  for (const project of getAllProjects()) parts.push(projectMarkdown(project.slug) ?? "");
  return parts.join("\n---\n\n");
}
