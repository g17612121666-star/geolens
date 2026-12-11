/** Modules scripts/vite-card-data.mjs builds from the photo data, case studies and manifest. */

declare module "virtual:photo-cards" {
  import type { PhotoCard } from "@/lib/photo-cards";
  type Cards = Record<string, PhotoCard | undefined>;
  export const CARDS: { lab: Cards; case: Cards; photo: Cards };
}

declare module "virtual:case-index-es" {
  const CASE_INDEX_ES: Record<string, { title: string; place: string; lede: string }>;
  export default CASE_INDEX_ES;
}

declare module "virtual:case-index" {
  import type { CaseSummary } from "@/lib/case-index";
  import type { CaseStudy } from "@/lib/cases";
  export const CASE_SUMMARIES: CaseSummary[];
  export const CASE_SUMMARIES_BY_REGION: CaseSummary[];
  export const REGIONS: CaseStudy["region"][];
}

declare module "virtual:image-credits" {
  /** One image on the credits page, from public/photos/manifest.json. */
  export interface ImageCredit {
    path: string;
    alt: string;
    credit: string;
    used_on: string;
    sourceUrl?: string;
    licenseUrl?: string;
  }
  export const IMAGE_CREDITS: ImageCredit[];
}
