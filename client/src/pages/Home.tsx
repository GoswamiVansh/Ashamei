import { Link } from 'react-router-dom';
import { lazy } from 'react';
import Hero from '../components/Hero';
import ActivityTimeline from '../components/ActivityTimeline';
import DeferredSection from '../components/DeferredSection';
const TestimonialSlider = lazy(() => import('../components/TestimonialSlider'));
const InitiativeReels = lazy(() => import('../components/InitiativeReels'));
import PartnerBanner from '../components/PartnerBanner';
import ScrollReveal from '../components/ScrollReveal';
import { programs } from '../utils/data';
import ResponsiveImage from '../components/ResponsiveImage';

const Home = () => {
  return (
    <main className="bg-white overflow-x-clip">
      {/* Hero Section */}
      <Hero />

      {/* Our thematic areas */}
      <ActivityTimeline programs={programs} />

      {/* Our Approach to Social Welfare Section (Cleaned institutional layout) */}
      <section className="py-20 bg-gradient-to-b from-orange-50/40 via-white to-gray-50/50 border-y border-gray-100 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Column: Authentic Photography & Field Metrics */}
            <ScrollReveal className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden shadow-xl border border-gray-200 bg-white group">
                <ResponsiveImage
                  src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=80"
                  alt="Ashamei Foundation community learning center"
                  width="1200"
                  height="800"
                  sizes="(min-width: 1280px) 580px, (min-width: 1024px) 45vw, 95vw"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-[400px] sm:h-[460px] object-cover object-center group-hover:scale-105 transition-transform duration-700 motion-reduce:transform-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {/* Institutional Field Note Overlay */}
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 bg-white/95 backdrop-blur-md rounded-2xl p-4 sm:p-6 shadow-xl border border-gray-200">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-widest text-orange-700">
                        Methodology Note
                      </span>
                      <p className="text-lg sm:text-xl font-black text-[#042F2E] tracking-tight leading-snug mt-1">
                        Community-Owned Infrastructure & Direct Allocation
                      </p>
                      <p className="text-xs text-gray-500 font-medium mt-1">
                        Ensuring long-term sustainability through local village governance.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Column: Approach Content & Checked Interventions */}
            <ScrollReveal delay={1} className="lg:col-span-6 space-y-8">
              <div>
                <span className="px-3.5 py-1 rounded-full bg-teal-50 text-[#042F2E] text-xs font-extrabold uppercase tracking-widest border border-teal-200">
                  Execution Standard
                </span>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#042F2E] tracking-tight leading-tight mt-3">
                  Our Approach to <br />
                  <span className="text-[#b8510b]">Grassroots Welfare</span>
                </h2>
                <div className="w-16 h-1.5 bg-orange-500 rounded-full mt-4" />
              </div>

              <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
                Rather than relying on short-term relief, we establish permanent community institutions. Our field operations integrate clinical check-ups, remedial schooling, and micro-entrepreneurship into unified village ecosystems.
              </p>

              {/* 3 Core Intervention Pillars */}
              <div className="space-y-4 pt-2">
                {[
                  {
                    title: 'Preventive & Primary Healthcare Clinics',
                    desc: 'Operating fixed and mobile diagnostic screening camps across underserved rural districts.',
                    slug: 'health-sector'
                  },
                  {
                    title: 'Remedial Education & Scholarship Grants',
                    desc: 'Supporting first-generation school learners with tuition assistance and digital hubs.',
                    slug: 'research-development-education'
                  },
                  {
                    title: 'Revolving Micro-Loans for Women SHGs',
                    desc: 'Disbursing zero-interest advances and providing market linkage for rural artisans.',
                    slug: 'livelihood-financial-inclusion'
                  },
                ].map((point, index) => (
                  <Link
                    key={index}
                    to={`/programs/${point.slug}`}
                    className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-gray-200/80 shadow-sm hover:shadow-md hover:border-orange-300/80 transition-all cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#042F2E] text-orange-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm font-bold text-sm">
                      ✓
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-[#042F2E]">{point.title}</h3>
                      <p className="text-sm text-gray-600 mt-0.5">{point.desc}</p>
                    </div>
                  </Link>
                ))}
              </div>

            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Initiatives Reels & YouTube Video Showcase Section */}
      <DeferredSection><InitiativeReels /></DeferredSection>

      {/* Testimonials Slider Section */}
      <DeferredSection><TestimonialSlider /></DeferredSection>

      {/* Institutional Call to Action Banner before Footer */}
      <PartnerBanner />
    </main>
  );
};

export default Home;
