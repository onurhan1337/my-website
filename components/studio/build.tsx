"use client";

import { ArrowUpRight } from "lucide-react";

/*
  Build on ikas: the way out of the toy and into the real thing. The docs
  live in one place, ikas Builders. Every link here was checked to resolve;
  pages that exist only in Turkish say so.
*/

const LINKS = [
  {
    title: "ikas Builders",
    note: "Themes, apps and the Admin API",
    href: "https://builders.ikas.com",
  },
  {
    title: "ikas Studio docs",
    note: "Build themes in the real Studio",
    tag: "Türkçe",
    href: "https://builders.ikas.com/docs/ikas-studio",
  },
  {
    title: "App development",
    note: "Apps that run on the ikas Admin Panel",
    tag: "Türkçe",
    href: "https://builders.ikas.com/docs/app-development",
  },
  {
    title: "Become an ikas partner",
    note: "The partner program",
    tag: "Türkçe",
    href: "https://ikas.com/tr/partner",
  },
  {
    title: "Partner Dashboard",
    note: "Already a partner? Sign in",
    href: "https://partners.ikas.com",
  },
];

export function BuildOnIkas() {
  return (
    <div className="st-build">
      <p className="st-heading">Build on ikas</p>
      <p className="st-build-intro">
        This Studio is a toy. The real one, and the apps and themes merchants
        use, are built on ikas. If you want to build for it, start here.
      </p>

      <ul className="st-links">
        {LINKS.map((link) => (
          <li key={link.href}>
            <a href={link.href} target="_blank" rel="noopener noreferrer" className="st-link">
              <span className="min-w-0 flex-1">
                <span className="st-link-title">
                  {link.title}
                  {link.tag && <span className="st-tag">{link.tag}</span>}
                </span>
                <span className="st-link-note">{link.note}</span>
              </span>
              <ArrowUpRight className="st-link-arrow" size={14} strokeWidth={1.75} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>

      <p className="st-build-intro">
        Questions about building on ikas?{" "}
        <a href="mailto:onurhandtr@gmail.com" className="st-inline-link">
          Write to me
        </a>
        .
      </p>
    </div>
  );
}
