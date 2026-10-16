import { useEffect, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { DEFAULT_BLOG_BANNER, POPULAR_SEARCHES, type BlogBanner } from "./constants";
import resolveMediaUrl from "../../utils/mediaUrl";
import ResponsiveImage, { getFallbackImageSource } from '../ResponsiveImage';

interface BlogHeroProps {
  banner: BlogBanner;
  /** The currently applied search term, owned by the page. */
  search: string;
  onSubmit: (value: string) => void;
}

/** Small orange "sparkle" marks that flank the collage in the design. */
const Sparkle = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
    <path d="M12 3v6M4.5 6l3.5 3.5M19.5 6L16 9.5" />
  </svg>
);

const BlogHero = ({ banner, search, onSubmit }: BlogHeroProps) => {
  const [draft, setDraft] = useState(search);

  // Keep the field in step when the page clears filters from elsewhere.
  useEffect(() => setDraft(search), [search]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(draft.trim());
  };

  const pick = (term: string) => {
    setDraft(term);
    onSubmit(term);
  };

  const background = resolveMediaUrl(banner.backgroundImage, DEFAULT_BLOG_BANNER.backgroundImage);
  const main = resolveMediaUrl(banner.mainImage, DEFAULT_BLOG_BANNER.mainImage);
  const sideOne = resolveMediaUrl(banner.sideImageOne, DEFAULT_BLOG_BANNER.sideImageOne);
  const sideTwo = resolveMediaUrl(banner.sideImageTwo, DEFAULT_BLOG_BANNER.sideImageTwo);

  return (
    <section className="relative overflow-hidden bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20">
      {/* Faded field photograph + dot texture behind the banner */}
      <ResponsiveImage
        src={background}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center opacity-[0.12]"
        sizes="100vw"
        loading="eager"
        fetchPriority="low"
        onError={event => { event.currentTarget.src = getFallbackImageSource(DEFAULT_BLOG_BANNER.backgroundImage); }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#042F2E] via-[#042F2E]/95 to-[#042F2E]/70" aria-hidden="true" />
      <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" aria-hidden="true" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Copy + search */}
          <div className="lg:col-span-7">
            <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
              Field Insights & Perspectives
            </span>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight mt-4">
              Our <span className="text-orange-400">Blog</span> & Stories
            </h1>

            <p className="text-teal-100/90 text-base sm:text-lg max-w-xl leading-relaxed mt-4">
              Real stories from the field, in-depth research, and perspectives that drive sustainable change.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 max-w-xl">
              <div className="flex items-center gap-2 bg-white rounded-2xl p-2 shadow-xl shadow-black/20">
                <div className="relative flex-1 min-w-0">
                  <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600" />
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Search articles, topics, authors..."
                    aria-label="Search articles"
                    className="w-full h-11 pl-11 pr-3 bg-transparent text-gray-800 text-base sm:text-sm font-medium placeholder:text-gray-600 placeholder:font-normal focus-visible:ring-2 focus-visible:ring-[#042F2E]"
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Search"
                  className="w-11 h-11 flex-shrink-0 inline-flex items-center justify-center rounded-xl bg-[#042F2E] text-white hover:bg-teal-900 transition-colors"
                >
                  <Search size={18} />
                </button>
              </div>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <span className="font-bold text-white/90">Popular:</span>
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => pick(term)}
                  className="text-teal-100/80 font-medium underline underline-offset-4 decoration-teal-100/30 hover:text-orange-300 hover:decoration-orange-300 transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          {/* Image collage */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <Sparkle className="hidden sm:block absolute -left-6 top-10 w-7 h-7 text-orange-400/90" />
              <Sparkle className="hidden sm:block absolute -right-2 -bottom-3 w-7 h-7 text-orange-400/90 rotate-180" />

              <div className="grid grid-cols-5 grid-rows-2 gap-3 sm:gap-4">
                <div className="col-span-3 row-span-2 rounded-2xl overflow-hidden border-4 border-white/90 shadow-2xl bg-teal-900/40">
                  <ResponsiveImage
                    src={main}
                    alt="Ashamei Foundation field work"
                    loading="eager"
                    fetchPriority="high"
                    sizes="(min-width: 1024px) 280px, (min-width: 640px) 260px, 60vw"
                    width={900}
                    height={1200}
                    className="w-full h-full object-cover aspect-[3/4]"
                    onError={event => { event.currentTarget.src = getFallbackImageSource(DEFAULT_BLOG_BANNER.mainImage, 640); }}
                  />
                </div>
                <div className="col-span-2 rounded-2xl overflow-hidden border-4 border-white/90 shadow-2xl bg-teal-900/40">
                  <ResponsiveImage
                    src={sideOne}
                    alt="Community programme"
                    loading="lazy"
                    sizes="(min-width: 1024px) 180px, (min-width: 640px) 170px, 40vw"
                    width={700}
                    height={700}
                    className="w-full h-full object-cover"
                    onError={event => { event.currentTarget.src = getFallbackImageSource(DEFAULT_BLOG_BANNER.sideImageOne, 320); }}
                  />
                </div>
                <div className="col-span-2 rounded-2xl overflow-hidden border-4 border-white/90 shadow-2xl bg-teal-900/40">
                  <ResponsiveImage
                    src={sideTwo}
                    alt="Sustainability initiative"
                    loading="lazy"
                    sizes="(min-width: 1024px) 180px, (min-width: 640px) 170px, 40vw"
                    width={700}
                    height={700}
                    className="w-full h-full object-cover"
                    onError={event => { event.currentTarget.src = getFallbackImageSource(DEFAULT_BLOG_BANNER.sideImageTwo, 320); }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BlogHero;
