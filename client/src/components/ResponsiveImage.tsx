import type { ImgHTMLAttributes } from 'react';
import { optimizedImages } from '../utils/optimizedImages';
import { API_URL } from '../utils/config';

type Props = ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string; mobileSrc?: string; mobileMedia?: string; mobileSizes?: string };
const fallbackAttempts = new WeakMap<HTMLImageElement, string>();
const originalAttempts = new WeakMap<HTMLImageElement, string>();

/** Transform only our public uploads; external hosts and signed URLs stay intact. */
export function uploadedImageSources(src: string) {
  let pathname = src;
  let origin = '';
  if (!src.startsWith('/uploads/')) {
    try {
      const url = new URL(src);
      const apiOrigin = API_URL || (typeof window !== 'undefined' ? window.location.origin : '');
      if (!apiOrigin || url.origin !== new URL(apiOrigin).origin || url.search || url.hash || url.username || url.password) return null;
      pathname = url.pathname;
      origin = url.origin;
    } catch { return null; }
  }
  if (!/^\/uploads\/(?:avatar-|banner-|gallery-)?[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(?:jpg|jpeg|png|webp|avif)$/i.test(pathname)) return null;
  const variant = (width: number) => `${origin}${pathname}?w=${width}&format=webp`;
  return { src: variant(960), srcSet: [320, 480, 640, 960, 1280, 1600].map(width => `${variant(width)} ${width}w`).join(', ') };
}

/** Resize only the existing Unsplash photo, retaining its crop and attribution parameters. */
export function unsplashImageSources(src: string) {
  let url: URL;
  try { url = new URL(src); } catch { return null; }
  if (url.protocol !== 'https:' || url.hostname !== 'images.unsplash.com') return null;
  const originalWidth = Number(url.searchParams.get('w'));
  const originalHeight = Number(url.searchParams.get('h'));
  const maxWidth = Number.isFinite(originalWidth) && originalWidth > 0 ? Math.min(originalWidth, 1600) : 1600;
  const ratio = originalWidth > 0 && originalHeight > 0 ? originalHeight / originalWidth : null;
  const widths = [...new Set([320, 480, 640, 960, 1280, 1600].filter(width => width < maxWidth).concat(maxWidth))];
  const variant = (width: number) => {
    const image = new URL(url);
    image.searchParams.set('auto', 'format');
    image.searchParams.set('fit', 'crop');
    image.searchParams.set('q', '75');
    image.searchParams.set('w', String(width));
    // Width descriptors describe actual pixels, so DPR must be controlled here.
    image.searchParams.set('dpr', '1');
    if (ratio) image.searchParams.set('h', String(Math.round(width * ratio)));
    return image.toString();
  };
  return {
    src: variant(Math.min(960, maxWidth)),
    srcSet: widths.map(width => `${variant(width)} ${width}w`).join(', '),
    width: ratio ? originalWidth : undefined,
    height: ratio ? originalHeight : undefined,
  };
}

/** A plain img.src fallback must point to one image rather than a source set. */
export function getFallbackImageSource(src: string, preferredWidth = 960) {
  const variants = optimizedImages[src]?.webp;
  if (variants?.length) return (variants.find(image => image.width >= preferredWidth) || variants.at(-1)!).src;
  return uploadedImageSources(src)?.src || unsplashImageSources(src)?.src || src;
}

/** Responsive sources preserve the original artwork and keep upload fallbacks usable. */
export default function ResponsiveImage({ src, alt, sizes = '100vw', mobileSrc, mobileMedia = '(max-width: 639px)', mobileSizes = sizes, loading = 'lazy', decoding = 'async', onError, ...props }: Props) {
  const upload = props.srcSet ? null : uploadedImageSources(src);
  const handleError: Props['onError'] = onError || upload ? event => {
    const image = event.currentTarget;
    // A picture/source or srcSet otherwise overrides a caller's img.src fallback.
    if (image.parentElement?.tagName === 'PICTURE') {
      image.parentElement.querySelectorAll('source').forEach(source => source.removeAttribute('srcset'));
    }
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
    if (upload && originalAttempts.get(image) !== src) {
      originalAttempts.set(image, src);
      image.src = src;
      return;
    }
    if (!onError || fallbackAttempts.get(image) === src) return;
    fallbackAttempts.set(image, src);
    onError(event);
  } : undefined;
  if (props.srcSet) return <img src={src} alt={alt} sizes={sizes} loading={loading} decoding={decoding} onError={handleError} {...props} />;
  const asset = optimizedImages[src];
  if (!asset) {
    const remote = upload || unsplashImageSources(src);
    return <img src={src} {...remote} sizes={remote ? sizes : undefined} alt={alt} loading={loading} decoding={decoding} onError={handleError} {...props} />;
  }
  const srcSet = (format: 'avif' | 'webp') => asset[format].map(image => `${image.src} ${image.width}w`).join(', ');
  const mobileAsset = mobileSrc ? optimizedImages[mobileSrc] : undefined;
  return (
    <picture className="contents">
      {mobileAsset && <>
        <source type="image/avif" media={mobileMedia} srcSet={mobileAsset.avif.map(image => `${image.src} ${image.width}w`).join(', ')} sizes={mobileSizes} width={mobileAsset.width} height={mobileAsset.height} />
        <source type="image/webp" media={mobileMedia} srcSet={mobileAsset.webp.map(image => `${image.src} ${image.width}w`).join(', ')} sizes={mobileSizes} width={mobileAsset.width} height={mobileAsset.height} />
      </>}
      <source type="image/avif" srcSet={srcSet('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet('webp')} sizes={sizes} />
      <img
        src={asset.webp.at(-1)!.src}
        srcSet={srcSet('webp')}
        sizes={sizes}
        width={asset.width}
        height={asset.height}
        alt={alt}
        loading={loading}
        decoding={decoding}
        onError={handleError}
        {...props}
      />
    </picture>
  );
}
