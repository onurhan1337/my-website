import type { z } from "zod";
import type { blogMetadataSchema } from "@/lib/schemas";

export type BlogMetadata = z.infer<typeof blogMetadataSchema>;

export interface BlogPost {
  metadata: BlogMetadata;
  slug: string;
  content: string;
  readingTime: number;
}

export interface BlogListItem {
  metadata: BlogMetadata;
  slug: string;
  readingTime: number;
}
