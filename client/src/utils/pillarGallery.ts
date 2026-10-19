export interface GalleryPhoto {
  url: string;
  alt: string;
}

/** Mirrors the server's per-gallery and per-save limits. */
export const MAX_GALLERY_PHOTOS = 24;
export const MAX_NEW_GALLERY_PHOTOS = 12;

/** Shown on every pillar page until an admin publishes that pillar's own gallery. */
export const DEFAULT_PILLAR_GALLERY: GalleryPhoto[] = [
  '/source-images/photo-1497486751825-1233686d5d80.933110c96179.webp',
  'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=800&q=80',
  '/source-images/photo-1584515979956-d9f6e5d09982.bd535c55b0d2.webp',
  '/source-images/photo-1488521787991-ed7bbaae773c.c8a95940546c.webp',
  'https://images.unsplash.com/photo-1518398046578-8cca57782e17?auto=format&fit=crop&w=800&q=80',
  '/source-images/photo-1509062522246-3755977927d7.d3fc48b49220.webp',
].map(url => ({ url, alt: '' }));
