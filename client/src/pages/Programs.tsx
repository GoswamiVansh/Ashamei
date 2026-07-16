import { useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import ScrollReveal from '../components/ScrollReveal';
import { programs } from '../utils/data';

const Programs = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const el = document.getElementById(location.hash.slice(1));
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location]);

  return (
    <main className="bg-white overflow-hidden">
      {/* Hero Banner */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            On-Ground Interventions
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Our 5 Program <span className="text-orange-400">Pillars</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Every intervention is designed with verified baseline data, community ownership, and strict institutional accountability across India.
          </p>
        </div>
      </section>

      {/* Program Details List */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-28">
        {programs.map((program, index) => (
          <article
            key={program.id}
            id={program.slug}
            className="scroll-mt-32 rounded-3xl bg-white border border-gray-200/80 p-8 sm:p-12 shadow-xl relative overflow-hidden"
          >
            {/* Top decorative badge */}
            <div className="flex items-center justify-between flex-wrap gap-4 pb-8 border-b border-gray-100">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-[#042F2E] text-orange-400 flex items-center justify-center text-2xl font-black tracking-wider shadow-md flex-shrink-0">
                  {program.icon}
                </div>
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1 rounded-full">
                    Pillar #{index + 1} • {program.category}
                  </span>
                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#042F2E] mt-1.5">
                    {program.title}
                  </h2>
                </div>
              </div>

              <Link
                to="/donate"
                className="bg-orange-50 hover:bg-orange-100 text-orange-600 font-bold px-6 py-3 rounded-xl border border-orange-200 transition-all text-sm flex items-center gap-2 shadow-sm"
              >
                <span>Support Pillar Allocation</span>
                <span>→</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8 items-start">
              {/* Left description & photo */}
              <ScrollReveal className="lg:col-span-7 space-y-6">
                <div className="rounded-2xl overflow-hidden aspect-[16/9] shadow-md border border-gray-100">
                  <img
                    src={program.image}
                    alt={`${program.title} intervention photo`}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#042F2E] uppercase tracking-wider text-xs text-orange-600">Overview & Field Objective</h3>
                  <p className="text-gray-700 leading-relaxed text-base sm:text-lg">
                    {program.fullDescription}
                  </p>
                </div>

                <div className="pt-4 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Key Activities & Field Methodologies:
                  </h4>
                  <div className="grid grid-cols-1 gap-3">
                    {program.activities.map((act, actIndex) => (
                      <div
                        key={actIndex}
                        className="flex items-start gap-3.5 p-4 rounded-2xl bg-gray-50 border border-gray-200/60 shadow-sm"
                      >
                        <span className="w-5 h-5 rounded-full bg-teal-80 border border-teal-200 text-[#042F2E] flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                          ✓
                        </span>
                        <span className="text-sm sm:text-base text-gray-700 leading-relaxed font-medium">{act}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollReveal>

              {/* Right impact metrics & institutional notes */}
              <ScrollReveal delay={1} className="lg:col-span-5 sticky top-32">
                <div className="bg-[#042F2E] rounded-3xl p-8 text-white space-y-6 shadow-xl relative overflow-hidden border border-teal-900">
                  <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-orange-500/10 rounded-full blur-xl pointer-events-none" />

                  <h4 className="text-xs font-bold tracking-widest text-orange-400 uppercase">
                    Audited Field Outcomes
                  </h4>

                  <div className="space-y-4">
                    {program.impact.map((imp, impIndex) => (
                      <div
                        key={impIndex}
                        className="p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-center justify-between"
                      >
                        <span className="text-sm font-semibold text-teal-100">{imp.metric}</span>
                        <span className="text-2xl sm:text-3xl font-black text-orange-400 tracking-tight">{imp.value}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-white/10 space-y-3">
                    <p className="text-xs text-teal-200 leading-relaxed">
                      * Verified through independent quarterly project accounting and direct beneficiary registers.
                    </p>
                    <Link
                      to="/get-involved"
                      className="block w-full text-center bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold py-4 rounded-xl shadow-lg transition-all text-sm tracking-wide"
                    >
                      Volunteer for {program.title} →
                    </Link>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </article>
        ))}
      </section>

      {/* Bottom CTA Banner */}
      <section className="py-20 bg-[#042F2E] text-white text-center border-t border-teal-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
            Institutional CSR & <span className="text-orange-400">Compliance Desk</span>
          </h2>
          <p className="text-teal-100/90 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Ashamei Foundation maintains strict compliance with Section 135 of the Companies Act, providing corporate partners with customized project architecture, third-party social audits, and timely utilization certificates.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <Link
              to="/contact"
              className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-8 py-4 rounded-xl shadow-xl shadow-orange-500/30 transition-all text-sm sm:text-base"
            >
              Contact CSR & Institutional Desk
            </Link>
            <Link
              to="/donate"
              className="bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-4 rounded-xl border border-white/20 transition-all text-sm sm:text-base"
            >
              Make a Direct Contribution
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Programs;
