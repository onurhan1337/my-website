/*
  Removed pages and where they now point. Mirrors public/_redirects, which
  the asset server applies on its own; with the Worker running first, this
  makes sure they hold either way.
*/
export const REDIRECTS: Record<string, string> = {
  "/blog/2024-blog-refresh": "/blog",
  "/blog/how-to-set-up-cypress-for-nextjs": "/blog",
  "/blog/use-an-ai-text-to-image-generator-model-in-replicate": "/blog",
  "/blog/mastering-IIFE-in-javascript": "/blog",
  "/blog/how-llms-work": "/blog",
  "/blog/understanding-ai-agents": "/blog",
  "/blog/building-a-component-library-from-scratch": "/blog",
  "/blog/use-markdown2pdf": "/blog",
  "/blog/automate-the-tasks-using-vercel-cron-jobs": "/blog",
  "/blog/clean-code-nedir": "/blog",
  "/blog/kodlamada-ifade-edici-isimler-kullanmanin-onemi": "/blog",
  "/blog/baslamak": "/blog",
  "/thoughts/build-break-rebuild": "/thoughts",
  "/thoughts/do_one_thing": "/thoughts",
  "/thoughts/rota-degisti": "/thoughts",
  "/projects/kizzle-studio": "https://kizzle.studio",
  "/projects/portfolio-website": "/projects",
  "/projects/thelood": "/projects",
  "/projects/outranked": "/projects",
  "/projects/quiver": "/projects",
  "/projects/ottoman-mezar": "/projects",
};
