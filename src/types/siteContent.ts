export type MediaId = string;
export interface Schedule { enabled: boolean; order: number; startsAt?: string; endsAt?: string }
export interface SiteBanner extends Schedule {
  id: string; kind: 'structured' | 'art'; title: string; subtitle?: string; description?: string;
  desktopMediaId?: MediaId; mobileMediaId?: MediaId; posterMediaId?: MediaId; alt: string;
  buttonLabel?: string; destination?: string; durationMs: number; transition: 'fade' | 'slide' | 'none';
  alignment: 'left' | 'center' | 'right'; fit: 'cover' | 'contain';
}
export interface SiteDistribution {
  id: string; platform: 'windows' | 'android' | 'google-play' | 'web'; url: string;
  officialSource: string; version?: string; sha256?: string;
}
export interface SiteProduct extends Schedule {
  id: string; projectRef?: string; name?: string; description?: string;
  logoMediaId?: MediaId; promoMediaId?: MediaId; commercialUrl?: string; buttonLabel?: string; distributions: SiteDistribution[];
}
export const sectionIds = ['institutional', 'solutions', 'featured', 'portfolio', 'downloads', 'methodology', 'about', 'faq', 'contact'] as const;
export interface SiteContent {
  schemaVersion: 1; banners: SiteBanner[]; products: SiteProduct[];
  sections: { id: typeof sectionIds[number]; visible: boolean; order: number }[];
  settings: { defaultDurationMs: number; defaultTransition: 'fade' | 'slide' | 'none' };
}
export interface CommercialMedia {
  id: string; contentType: string; bytes: number; width: number; height: number; sha256: string;
  createdAt: string; purpose: 'logo' | 'banner'; deleted?: boolean; animated?:boolean; durationMs?:number;
}
export interface SiteRelease {
  id: string; createdAt: string; content: SiteContent; mediaIds: string[]; sha256: string; draftRevision?: string;
}
export interface SiteControl {
  schemaVersion: 1; draft: SiteContent; draftRevision: string; media: Record<string, CommercialMedia>;
  releases: { id: string; createdAt: string; mediaIds: string[] }[];
  active: string | null; previous: string | null;
}
