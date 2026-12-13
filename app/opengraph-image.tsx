import { card } from "@/lib/og";
import { OG_SIZE } from "@/lib/site";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Onurhan Demir, Developer Advocate & Frontend Developer at ikas, in Ankara";

export default function OGImage() {
  return card({
    title: "Developer Advocate & Frontend Developer at ikas",
    subtitle: "Writing about frontend, e-commerce and agents.",
    meta: "Ankara",
  });
}
