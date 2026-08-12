import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Hero from '../components/Hero';
import ActivityTimeline from '../components/ActivityTimeline';
import TestimonialSlider from '../components/TestimonialSlider';
import InitiativeReels from '../components/InitiativeReels';
import ScrollReveal from '../components/ScrollReveal';
import { programs } from '../utils/data';

const Home = () => {
  const navigate = useNavigate();

  return (
    <main className="bg-white overflow-hidden">
      {/* Hero Section */}
      <Hero />

      {/* Our Core Activities Section — Premium Timeline with Framer Motion */}
      <section className="pt-8 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-20 sm:mb-24"
        >
          <span className="px-3.5 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-extrabold uppercase tracking-widest">
            Direct Interventions
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#042F2E] tracking-tight leading-tight mt-4">
            Our Core Activities & Field Operations
          </h2>
          <div className="w-20 h-1.5 bg-orange-500 rounded-full mt-5 mx-auto" />
          <p className="text-gray-600 text-base sm:text-lg leading-relaxed mt-6">
            We implement structured, community-centered programs across healthcare, applied research, sustainable livelihoods, institutional CSR, and micro-grants. Each activity is operated with zero intermediaries to ensure maximum grassroots impact.
          </p>
        </motion.div>

        {/* Timeline */}
        <ActivityTimeline programs={programs} />
      </section>

      {/* Our Approach to Social Welfare Section (Cleaned institutional layout) */}
      <section className="py-20 bg-gradient-to-b from-orange-50/40 via-white to-gray-50/50 border-y border-gray-100 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Column: Authentic Photography & Field Metrics */}
            <ScrollReveal className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden shadow-xl border border-gray-200 bg-white group">
                <img
                  src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=80"
                  alt="Ashamei Foundation community learning center"
                  className="w-full h-[460px] object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {/* Institutional Field Note Overlay */}
                <div className="absolute bottom-6 left-6 right-6 bg-white/95 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-gray-200">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-widest text-orange-600">
                        Methodology Note
                      </span>
                      <p className="text-lg sm:text-xl font-black text-[#042F2E] tracking-tight leading-snug mt-1">
                        Community-Owned Infrastructure & Direct Allocation
                      </p>
                      <p className="text-xs text-gray-500 font-medium mt-1">
                        Ensuring long-term sustainability through local village governance.
                      </p>
                    </div>
                    <div className="w-14 h-14 rounded-xl bg-[#042F2E] text-white font-bold flex flex-col items-center justify-center text-center p-2 flex-shrink-0 shadow-md">
                      <span className="text-base leading-none text-orange-400">80G</span>
                      <span className="text-[10px] uppercase tracking-tighter mt-0.5">Exempt</span>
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
                  Grassroots Welfare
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
                  <div
                    key={index}
                    onClick={() => navigate(`/programs/${point.slug}`)}
                    className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-gray-200/80 shadow-sm hover:shadow-md hover:border-orange-300/80 transition-all cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#042F2E] text-orange-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm font-bold text-sm">
                      ✓
                    </div>
                    <div>
                      <h4 className="text-base sm:text-lg font-bold text-[#042F2E]">{point.title}</h4>
                      <p className="text-sm text-gray-600 mt-0.5">{point.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-4">
                <Link
                  to="/about"
                  className="bg-[#042F2E] hover:bg-teal-900 text-white font-bold px-7 py-3.5 rounded-xl shadow-md transition-all text-sm tracking-wide"
                >
                  Read Our Statutory Report →
                </Link>
                <Link
                  to="/get-involved"
                  className="bg-white hover:bg-orange-50 text-orange-600 font-bold px-7 py-3.5 rounded-xl border border-gray-300 hover:border-orange-300 transition-all text-sm shadow-sm"
                >
                  Volunteer On-Ground
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Initiatives Reels & YouTube Video Showcase Section */}
      <InitiativeReels />

      {/* Testimonials Slider Section */}
      <TestimonialSlider />

      {/* Institutional Call to Action Banner before Footer */}
      <section className="py-20 bg-[#042F2E] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Support Direct Field Operations
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight">
            Partner With Our <span className="text-orange-400">Grassroots Initiatives</span>
          </h2>
          <p className="text-teal-100/90 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Every contribution directly funds medical check-up camps, tuition grants for first-generation learners, and micro-capital for women self-help groups. We maintain 100% compliance under Section 80G and Section 135 of the Companies Act.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <Link
              to="/donate"
              className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-8 py-4 rounded-xl shadow-xl shadow-orange-500/30 transition-all text-base tracking-wide"
            >
              ❤️ Make a Tax-Exempt Donation
            </Link>
            <Link
              to="/contact"
              className="bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-4 rounded-xl border border-white/20 backdrop-blur-md transition-all text-base"
            >
              Contact CSR & Institutional Desk
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Home;
