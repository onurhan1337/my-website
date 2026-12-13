"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { openStudio } from "@/components/studio/model";

const SECRET = "ikas";

/** Typing "ikas" anywhere opens Studio on the home page; on the home page, S does too. */
export function StudioTrigger() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let typed = "";

    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.closest("input, textarea, select")
      ) {
        return;
      }
      if (event.key.length !== 1) return;

      // On the home page, S opens Studio straight away, but only when nothing
      // else has focus: a single-key shortcut shouldn't fire from a control.
      const idle = !document.activeElement || document.activeElement === document.body;
      if (pathname === "/" && idle && event.key.toLowerCase() === "s" && !event.shiftKey) {
        openStudio();
      }

      typed = (typed + event.key.toLowerCase()).slice(-SECRET.length);
      if (typed !== SECRET) return;
      typed = "";

      if (pathname === "/") openStudio();
      else router.push("/#studio");
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname, router]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("od:greeted")) return;
      sessionStorage.setItem("od:greeted", "1");
    } catch {}
    console.log(
      "%cBuilding apps or themes on ikas? Start at https://ikas.dev and say hi: onurhandtr@gmail.com\n%cPress S on the home page, or type “ikas” anywhere, to open Studio.",
      "font: 13px/1.7 system-ui, sans-serif;",
      "font: 13px/1.7 system-ui, sans-serif; color: #6e6e73;"
    );
  }, []);

  return null;
}
