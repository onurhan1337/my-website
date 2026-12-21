import { REDIRECTS } from "./redirects";

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface WaitContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface Env {
  ASSETS: AssetsBinding;
  KIZZLE_KEY_ID: string;
  KIZZLE_ENDPOINT?: string;
  KIZZLE_SECRET?: string;
  KIZZLE_SITE_HOST?: string;
}

const UA_HINTS = ["bot", "crawler", "spider", "gpt", "ai", "claude", "anthropic"];
const SEC_FETCH_SITES = ["cross-site", "same-site", "same-origin", "none"];
const TAGGED_QUERY = /(^|[?&])(utm_source|ref|source|src)=/;
const DEFAULT_ENDPOINT = "https://kizzle.studio/api/ingest/events";

interface Landing {
  userAgent: string;
  referrer: string;
  query: string;
  secFetchSite: string;
  secFetchDest: string;
  siteHost: string;
}

function isAutomated(userAgent: string): boolean {
  if (userAgent.length === 0) return true;
  const ua = userAgent.toLowerCase();
  return UA_HINTS.some((hint) => ua.includes(hint));
}

function isExternalReferrer(referrer: string, siteHost: string): boolean {
  if (referrer.length === 0) return false;
  try {
    return new URL(referrer).hostname.toLowerCase() !== siteHost;
  } catch {
    return false;
  }
}

function isReferrerlessEntry(landing: Landing): boolean {
  if (landing.referrer.length > 0) return false;
  if (landing.secFetchDest !== "document") return false;
  return landing.secFetchSite === "cross-site" || landing.secFetchSite === "none";
}

function shouldSend(landing: Landing): boolean {
  if (isAutomated(landing.userAgent)) return true;
  if (isExternalReferrer(landing.referrer, landing.siteHost)) return true;
  if (TAGGED_QUERY.test(landing.query)) return true;
  return isReferrerlessEntry(landing);
}

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function recordEvent(request: Request, response: Response, env: Env): Promise<void> {
  const secret = env.KIZZLE_SECRET;
  if (!secret || !env.KIZZLE_KEY_ID) return;

  const url = new URL(request.url);
  const secFetchSite = request.headers.get("sec-fetch-site") ?? "";
  const landing: Landing = {
    userAgent: request.headers.get("user-agent") ?? "",
    referrer: request.headers.get("referer") ?? "",
    query: url.search,
    secFetchSite: SEC_FETCH_SITES.includes(secFetchSite) ? secFetchSite : "",
    secFetchDest: request.headers.get("sec-fetch-dest") ?? "",
    siteHost: (env.KIZZLE_SITE_HOST ?? url.hostname).toLowerCase(),
  };
  if (!shouldSend(landing)) return;

  const body = JSON.stringify({
    id: crypto.randomUUID(),
    kind: isAutomated(landing.userAgent) ? "crawler" : "referral",
    path: url.hostname === SKILLS_HOST ? `/skills${url.pathname}` : url.pathname,
    query: landing.query,
    userAgent: landing.userAgent,
    referrer: landing.referrer,
    secFetchSite: landing.secFetchSite,
    ip: request.headers.get("cf-connecting-ip") ?? "",
    status: response.status,
    occurredAt: new Date().toISOString(),
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = await sign(`${timestamp}.${body}`, secret);

  await fetch(env.KIZZLE_ENDPOINT ?? DEFAULT_ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/x-ndjson",
      "x-kizzle-key-id": env.KIZZLE_KEY_ID,
      "x-kizzle-timestamp": timestamp,
      "x-kizzle-signature": signature,
    },
    body,
  }).catch(() => undefined);
}

/* ── For agents ───────────────────────────────────────────────────────────
   Every page has a Markdown twin next to it (/blog/kevi-app.md). A client
   that prefers text/markdown over HTML gets the twin at the page's own URL;
   everyone else gets HTML with a Link header pointing at the twin. */

const HAS_TWIN = /^\/$|^\/(blog|thoughts|projects)\/[^/.]+$/;

function quality(accept: string, type: string): number {
  for (const part of accept.split(",")) {
    const [name, ...params] = part.trim().split(";");
    if (name.trim() !== type) continue;
    const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
    return q ? Number(q.slice(2)) || 0 : 1;
  }
  return -1;
}

function prefersMarkdown(request: Request): boolean {
  const accept = request.headers.get("accept") ?? "";
  const markdown = quality(accept, "text/markdown");
  return markdown > 0 && markdown >= quality(accept, "text/html");
}

function twinOf(pathname: string): string {
  return pathname === "/" ? "/index.md" : `${pathname}.md`;
}

function withHeaders(response: Response, headers: Record<string, string>): Response {
  const next = new Response(response.body, response);
  for (const [key, value] of Object.entries(headers)) next.headers.set(key, value);
  return next;
}

/* ── skills.onurhan.dev ───────────────────────────────────────────────────
   Its pages are plain files in public/skills, one folder per skill. The
   subdomain drops the /skills prefix, and the same paths on the main site
   point here, so each page has one address. Fonts are shared. */

const SKILLS_HOST = "skills.onurhan.dev";

async function serveSkills(request: Request, env: Env, url: URL): Promise<Response> {
  const { pathname } = url;
  if (pathname.startsWith("/fonts/") || pathname === "/logo.svg") return env.ASSETS.fetch(request);

  // Pages are folders: /oil-painting is /oil-painting/, so relative links hold.
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  if (last === "index.html" || (last && !last.includes("."))) {
    const to = last === "index.html" ? pathname.slice(0, -last.length) : `${pathname}/`;
    return Response.redirect(`${url.origin}${to}${url.search}`, 301);
  }
  return env.ASSETS.fetch(new Request(new URL(`/skills${pathname}`, url), request));
}

async function serve(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.hostname === SKILLS_HOST) return serveSkills(request, env, url);

  const path = url.pathname.replace(/\/$/, "") || "/";

  if (url.hostname.endsWith("onurhan.dev") && /^\/skills(\/|$)/.test(url.pathname)) {
    return Response.redirect(`https://${SKILLS_HOST}${url.pathname.slice(7) || "/"}${url.search}`, 301);
  }

  const moved = REDIRECTS[path];
  if (moved) return Response.redirect(new URL(moved, url).toString(), 301);

  if (request.method === "GET" && HAS_TWIN.test(path) && prefersMarkdown(request)) {
    const twin = await env.ASSETS.fetch(new Request(new URL(twinOf(path), url), request));
    if (twin.ok) {
      return withHeaders(twin, {
        "Content-Type": "text/markdown; charset=utf-8",
        Vary: "Accept",
      });
    }
  }

  const response = await env.ASSETS.fetch(request);

  if (path.endsWith(".md")) {
    return withHeaders(response, { "Content-Type": "text/markdown; charset=utf-8" });
  }
  if (path.endsWith("/opengraph-image")) {
    return withHeaders(response, { "Content-Type": "image/png" });
  }
  if (response.ok && HAS_TWIN.test(path)) {
    return withHeaders(response, {
      Link: `<${twinOf(path)}>; rel="alternate"; type="text/markdown"`,
      Vary: "Accept",
    });
  }
  return response;
}

const worker = {
  async fetch(request: Request, env: Env, ctx: WaitContext): Promise<Response> {
    const response = await serve(request, env);
    if (request.method === "GET" && response.status < 500) {
      ctx.waitUntil(recordEvent(request, response, env));
    }
    return response;
  },
};

export default worker;
