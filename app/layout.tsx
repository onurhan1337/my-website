import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "./globals.css";

import { Header } from "@/components/header";
import { Navigated } from "@/components/navigated";
import { StudioTrigger } from "@/components/studio-trigger";
import {
  AUTHOR,
  FEED_URL,
  PERSON_ID,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  baseOpenGraph,
  baseTwitter,
  jsonLd,
} from "@/lib/site";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#101011" },
  ],
  colorScheme: "light dark",
};

/*
  Runs before paint, so nothing on the page jumps once React arrives.
  - Counts visits: one per session. The home page cuts a notch for each.
  - Remembers when the previous visit was, to mark what's new since.
  - Marks a session as seen, so the home page only assembles itself once.
  - Remembers a reader who chose Turkish, so the home page doesn't flash English.
  - Applies whatever was published from Studio: section order, hidden
    sections, typeface and color scheme.
*/
const bootScript = `try{var d=document.documentElement,s=sessionStorage,l=localStorage;if(l.getItem("od:voice")==="tr")d.dataset.lang="tr";if(s.getItem("od:session")){d.dataset.seen=""}else{l.setItem("od:visits",String((+l.getItem("od:visits")||0)+1));s.setItem("od:prev",l.getItem("od:last")||"");l.setItem("od:last",String(Date.now()));s.setItem("od:session","1")}var p=JSON.parse(l.getItem("od:studio")||"null");if(p){var f=p.font||p.kit;if(f&&f!=="inter")d.dataset.kit=f;if(p.scheme&&p.scheme!=="auto")d.dataset.theme=p.scheme;(p.order||[]).forEach(function(k,i){d.style.setProperty("--order-"+k,String(i))});(p.hidden||[]).forEach(function(k){d.setAttribute("data-hide-"+k,"")})}}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  authors: [{ name: AUTHOR, url: SITE_URL }],
  creator: AUTHOR,
  publisher: AUTHOR,
  openGraph: {
    ...baseOpenGraph,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    ...baseTwitter,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
    other: {
      rel: "icon",
      url: "/logo.svg",
    },
  },
  verification: {
    google: "K1pkJ72cY3DylswXke2MHJGxmjJ91WXwgozcCICvFrU",
  },
  // No canonical here: it would be inherited by every page that forgets its own.
  alternates: {
    types: {
      "application/rss+xml": FEED_URL,
    },
  },
};

/* The only Person on the site. Pages point at it by @id. */
const personStructuredData = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": PERSON_ID,
  name: AUTHOR,
  url: SITE_URL,
  jobTitle: "Developer Advocate & Frontend Developer",
  description: SITE_DESCRIPTION,
  worksFor: {
    "@type": "Organization",
    name: "ikas",
    url: "https://ikas.com",
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Ankara",
    addressCountry: "TR",
  },
  knowsAbout: [
    "Frontend Development",
    "Developer Relations",
    "E-commerce",
    "AI Agents",
    "React",
    "Next.js",
    "TypeScript",
  ],
  sameAs: [
    "https://github.com/onurhan1337",
    "https://x.com/onurhan1337",
    "https://youtube.com/@onurhandev",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Latin Inter is on every page; Latin Extended loads only where it's needed.
  preload("/fonts/inter-latin.2870bcb8.woff2", {
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  });

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="bg-paper text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(personStructuredData) }}
        />
        <div className="site mx-auto w-full max-w-[640px] px-6 pb-20 pt-10 sm:pt-14">
          <Header />
          <main>{children}</main>
        </div>
        <StudioTrigger />
        <Navigated />
      </body>
    </html>
  );
}
