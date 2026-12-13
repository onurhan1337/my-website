export interface Project {
  id: string;
  slug: string;
  title: string;
  description: string;
  /** Short enough to follow a comma: "Zen, kanban for small teams". */
  note: string;
  longDescription: string;
  image: string;
  screenshots: string[];
  highlights: { title: string; description: string }[];
  tags: string[];
  category: "open-source" | "e-commerce" | "web" | "saas";
  liveUrl?: string;
  githubUrl?: string;
  featured: boolean;
  date: string;
}

export const projects: Project[] = [
  {
    id: "3",
    slug: "zen",
    title: "Zen",
    description: "Kanban-style project management tool for teams with real-time collaboration, drag-and-drop boards, and workspaces.",
    note: "kanban for small teams",
    longDescription:
      "A collaborative project management tool built for modern teams. Zen provides an intuitive Kanban-style board interface with real-time collaboration, drag-and-drop task organization, team workspaces, and comprehensive project tracking. Built to help teams stay organized, focused, and productive.",
    image: "/images/projects/zen.webp",
    screenshots: [],
    highlights: [
      { title: "Kanban Boards", description: "Intuitive drag-and-drop boards for visual task management across all project stages." },
      { title: "Real-time Sync", description: "Team members see updates instantly with collaborative editing and live state synchronization." },
      { title: "Workspaces", description: "Organize projects into workspaces with granular access control and team management." },
    ],
    tags: ["TypeScript", "React", "Project Management"],
    category: "open-source",
    githubUrl: "https://github.com/onurhan1337/zen",
    featured: false,
    date: "2024-03-15",
  },
  {
    id: "5",
    slug: "iron-athletics-club",
    title: "Iron Athletics Club",
    description: "Brand-led e-commerce store built on ikas — custom theme development with 20+ pages delivered in 23 days.",
    note: "an ikas theme, 20 pages in 23 days",
    longDescription:
      "I built a custom theme from scratch for Iron Athletics Club on the ikas platform — 20+ pages designed and developed with full ikas integration, delivered in 23 days.\n\nAfter the initial launch, I continued with an ongoing collaboration model. For the RESTOCK.02 launch, I delivered major updates, improvements, and customer experience enhancements.\n\nEvery feature was designed to directly improve sales performance: upsell and cross-sell campaigns to increase average order value, cart menu optimizations with recommended products, coupon codes, free shipping bar, and tiered gift rewards, quick-add popups on product pages, and countdown heroes with live stock indicators on launch pages.",
    image: "/images/projects/iron-athletics-club.webp",
    screenshots: [
      "/images/projects/iac-detail-1.avif",
    ],
    highlights: [
      { title: "Custom ikas Theme", description: "20+ page custom theme built from scratch on ikas, delivered in 23 days with full platform integration." },
      { title: "Upsell & Cross-sell", description: "Strategic campaigns and in-cart flows that increase average order value across the shopping journey." },
      { title: "Cart Optimization", description: "Recommended products, coupon codes, free shipping bar, and tiered gift rewards in the cart menu." },
      { title: "Quick Add", description: "Product page quick-add popup for frictionless purchasing and faster checkout flow." },
      { title: "RESTOCK.02", description: "Post-launch optimizations across product pages, navigation, mobile experience, and launch workflows." },
    ],
    tags: ["ikas", "E-commerce", "Theme Development", "Storefront", "Campaigns"],
    category: "e-commerce",
    liveUrl: "https://ironathleticsclub.com",
    featured: true,
    date: "2026-06-10",
  },
  {
    id: "8",
    slug: "recoil",
    title: "Recoil",
    description: "Personal knowledge management app with AI-powered semantic search and interactive knowledge graph visualization.",
    note: "notes you can search by meaning",
    longDescription:
      "Recoil helps you capture, organize, and retrieve your notes using semantic search. The app generates embeddings for your notes, enabling you to find related content based on meaning rather than keywords. An AI chat assistant answers questions using your notes as context, and an interactive knowledge graph visualizes semantic connections between your ideas.",
    image: "/images/projects/recoil.webp",
    screenshots: [],
    highlights: [
      { title: "Semantic Search", description: "Find notes by meaning using vector embeddings and cosine similarity — not just keyword matches." },
      { title: "AI Chat", description: "Ask questions and get answers based on your notes with citations to source material." },
      { title: "Knowledge Graph", description: "Interactive visualization of semantic relationships between your notes for serendipitous discovery." },
      { title: "Collections & Templates", description: "Organize notes into logical groups and create reusable note structures with templates." },
      { title: "Reminders & Analytics", description: "Schedule email and in-app notifications, track note creation patterns and category distributions." },
    ],
    tags: ["Next.js", "TypeScript", "Supabase", "AI", "React"],
    category: "open-source",
    githubUrl: "https://github.com/onurhan1337/recoil",
    featured: false,
    date: "2026-01-12",
  },
  {
    id: "10",
    slug: "asta",
    title: "Asta",
    description: "AI-powered SaaS platform with structured AI output, Stripe payments, and a performance-optimized Node.js backend.",
    note: "an AI SaaS, built end to end",
    longDescription:
      "I designed and developed Asta from scratch as an AI-powered SaaS platform. Landing page, dashboard, Node.js backend, Stripe payment integration, and structured AI output — all layers delivered end-to-end. The backend uses batching and service workers for workload management under high traffic. AI integration delivers consistent, processable results through structured output. The dashboard transforms complex data into an intuitive interface, and Stripe handles subscriptions and payment flows seamlessly.",
    image: "/images/projects/asta.webp",
    screenshots: [
      "/images/projects/asta-detail-1.webp",
    ],
    highlights: [
      { title: "Node.js Backend", description: "Batching and service workers for efficient workload management and stable performance under high traffic." },
      { title: "AI Integration", description: "Structured output for consistent, processable AI results with reliable production performance." },
      { title: "Dashboard", description: "Intuitive interface that transforms complex AI data into clear, actionable insights." },
      { title: "Stripe Payments", description: "Subscription and payment flow integration with seamless checkout and billing management." },
      { title: "End-to-End Delivery", description: "Landing page, dashboard, backend, and payments — all layers delivered as a cohesive platform." },
    ],
    tags: ["AI", "SaaS", "Node.js", "Stripe", "Next.js"],
    category: "saas",
    featured: false,
    liveUrl: "https://useasta.com",
    date: "2026-12-01",
  },
]

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export function getAllProjects(): Project[] {
  return [...projects].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });
}
