import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';

const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center pt-20 sm:pt-24 lg:pt-28 pb-16 sm:pb-24 overflow-hidden bg-[#042F2E]">
      {/* Background Banner Image */}
      <div className="absolute inset-0 z-0">
        <ResponsiveImage
          src="/hero-banner.png"
          mobileSrc="/hero-banner-mobile.png"
          mobileMedia="(max-width: 639px) and (max-aspect-ratio: 768/875)"
          mobileSizes="88vh"
          alt=""
          loading="eager"
          fetchPriority="high"
          sizes="(max-aspect-ratio: 1798/875) 206vh, 100vw"
          className="w-full h-full object-cover object-[65%_35%] sm:object-center scale-100 sm:scale-105"
        />
        {/* Soft, warm sunlight matching the upper-left glow in the reference. */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at 12% 0%, rgba(255, 250, 232, 0.56) 0%, rgba(255, 250, 232, 0.24) 18%, rgba(255, 250, 232, 0.06) 34%, rgba(255, 250, 232, 0) 52%)',
          }}
        />

        {/* Deep teal behind the copy, fading away from the sunlit right side. */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `
              radial-gradient(ellipse at 0% 65%, rgba(0, 43, 46, 0.82) 0%, rgba(0, 43, 46, 0.60) 30%, rgba(0, 43, 46, 0.18) 55%, rgba(0, 43, 46, 0) 74%),
              radial-gradient(ellipse at 65% 0%, rgba(0, 43, 46, 0.30) 0%, rgba(0, 43, 46, 0.10) 28%, rgba(0, 43, 46, 0) 52%),
              linear-gradient(to top, rgba(0, 43, 46, 0.60) 0%, rgba(0, 43, 46, 0.18) 14%, rgba(0, 43, 46, 0) 32%)
            `,
          }}
        />
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full flex flex-col lg:flex-row items-center justify-between">

        {/* Hero title and thematic areas link */}
        <div
          className="lg:w-7/12 max-w-3xl space-y-6 sm:space-y-8 lg:pr-12 w-full"
        >
          {/* Main Title */}
          <div className="space-y-3 sm:space-y-4">
            <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-white leading-[1.12] sm:leading-[1.08] tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]">
              Direct Community Interventions Across <span className="text-orange-400 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">India.</span>
            </h1>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4 w-full sm:w-auto">
            <Link
              to="/programs"
              className="group flex items-center justify-center gap-3 bg-orange-500 hover:bg-orange-400 text-[#042F2E] font-extrabold px-6 py-4 sm:px-8 rounded-xl shadow-xl transition-all text-sm sm:text-base tracking-wide text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span>Explore Our Thematic Areas</span>
              <svg
                className="w-5 h-5 group-hover:translate-x-1 transition-transform flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>

            <Link
              to="/get-involved"
              className="group inline-flex items-center justify-center gap-2 px-2 py-4 text-white font-bold text-sm sm:text-base transition-colors hover:text-orange-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span className="underline underline-offset-[6px] decoration-2 decoration-white/60 transition-colors group-hover:decoration-orange-300">Get Involved</span>
              <ArrowUpRight
                className="w-5 h-5 flex-shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

      </div>

    </section>
  );
};

export default Hero;
