export type {
  BlogMetadata,
  BlogPost,
  BlogListItem,
} from "./blog";

export type {
  ThoughtMetadata,
  ThoughtPost,
} from "./thought";

export interface CachedResult<T> {
  metadata: T;
  content: string;
  mtime: number;
}

export interface Heading {
  title: string;
  id: string;
}

export interface TableOfContentsProps {
  headings: Heading[];
}

export interface LinkCardProps {
  title: string;
  link: string;
}

export interface BuyMeACoffeeProps {
  username: string;
}

export interface CodeStep {
  code: string;
  explanation: string;
  state?: Record<string, unknown>;
  title?: string;
}

export interface CodePlaygroundProps {
  steps: CodeStep[];
  language?: string;
}
