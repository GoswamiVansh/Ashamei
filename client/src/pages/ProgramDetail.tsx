import { useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ScrollReveal from '../components/ScrollReveal';
import { programs } from '../utils/data';

const ProgramDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const program = programs.find((p) => p.slug === slug);

  useEffect(() => {
    if (!program) {
      navigate('/programs');
    } else {
      window.scrollTo(0, 0);
    }
  }, [program, navigate]);

  if (!program) {
    return null;
  }

  const index = programs.findIndex((p) => p.slug === slug);

  // Generic placeholder gallery images (you can replace these with actual program-specific images later)
  const galleryImages = [
    'https://images.unsplash.com/photo-1593113580332-ce2888ba3000?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1532938911079-1b06ac7ce122?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1518398046578-8cca57782e17?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'
  ];

  return (
    <main className="bg-white overflow-hidden min-h-screen">
      {/* Hero Banner with Image */}
      <section className="relative pt-32 pb-24 sm:pt-40 sm:pb-32 overflow-hidden">
        <div className="absolute inset-0">
          <img src={program.image} alt={program.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-[#042F2E]/80 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#042F2E] via-[#042F2E]/60 to-transparent" />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          <span className="bg-orange-500/90 backdrop-blur-sm text-white border border-orange-400 text-xs font-extrabold uppercase tracking-widest px-5 py-2 rounded-full inline-block shadow-lg">
            Pillar #{index + 1} • {program.category}
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-white tracking-tight drop-shadow-md">
            {program.title}
          </h1>
          <p className="text-teal-50 text-lg sm:text-xl md:text-2xl max-w-3xl mx-auto leading-relaxed font-medium drop-shadow-sm">
            {program.shortDescription}
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20 space-y-16 pb-20">
        
        {/* Navigation & Action Bar */}
        <div className="flex flex-wrap justify-between items-center bg-white p-4 sm:p-5 rounded-2xl shadow-xl border border-gray-100 gap-4">
           <Link to="/programs" className="flex items-center gap-2 text-teal-800 hover:text-orange-500 font-bold px-2 transition-colors">
             <span>←</span>
             <span>Back to All Pillars</span>
           </Link>
           <Link to="/donate" className="bg-orange-500 hover:bg-orange-600 text-white font-extrabold px-8 py-3 rounded-xl shadow-md transition-colors text-sm sm:text-base">
             Support {program.title}
           </Link>
        </div>

        {/* Pillar Information */}
        <ScrollReveal>
          <article className="bg-white rounded-[2rem] p-8 sm:p-12 shadow-2xl border border-gray-100 relative overflow-hidden">
            {/* Decorative background element */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-teal-50 rounded-full blur-3xl pointer-events-none" />

            <div className="space-y-12 relative z-10">
              <div className="space-y-5 max-w-4xl">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#042F2E] text-orange-400 flex items-center justify-center text-xl font-black shadow-md flex-shrink-0">
                    {program.icon}
                  </div>
                  <h3 className="text-3xl font-black text-[#042F2E] uppercase tracking-tight">Overview & Field Objective</h3>
                </div>
                <p className="text-gray-700 leading-relaxed text-lg sm:text-xl pl-0 sm:pl-18">{program.fullDescription}</p>
              </div>

              <div className="space-y-6">
                <h4 className="text-xl font-black text-[#042F2E] border-b border-gray-100 pb-3">Key Activities & Field Methodologies</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {program.activities.map((act, actIndex) => (
                    <div
                      key={actIndex}
                      className="flex items-start gap-4 p-5 rounded-2xl bg-gray-50 border border-gray-200/60 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <span className="w-6 h-6 rounded-full bg-teal-100 border border-teal-200 text-teal-800 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                        ✓
                      </span>
                      <span className="text-base text-gray-700 leading-relaxed font-medium">{act}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-8 border-t border-gray-100 text-center sm:text-left">
                <Link
                  to="/get-involved"
                  className="inline-block w-full sm:w-auto text-center bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold py-4 px-10 rounded-xl shadow-[0_12px_30px_rgba(249,115,22,0.3)] hover:-translate-y-1 transition-all text-base tracking-wide"
                >
                  Volunteer for {program.title} →
                </Link>
              </div>
            </div>
          </article>
        </ScrollReveal>

        {/* Photo Gallery */}
        <ScrollReveal delay={0.2}>
          <section className="space-y-8 pt-8">
            <div className="text-center space-y-2">
              <h3 className="text-3xl sm:text-4xl font-black text-[#042F2E]">Field Photo Gallery</h3>
              <p className="text-gray-500 font-medium">On-ground impact and community engagement</p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {galleryImages.map((img, idx) => (
                <div key={idx} className="group relative aspect-square rounded-2xl overflow-hidden shadow-md cursor-pointer">
                  <img 
                    src={img} 
                    alt={`Gallery photo ${idx + 1}`} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out"
                  />
                  <div className="absolute inset-0 bg-[#042F2E]/0 group-hover:bg-[#042F2E]/20 transition-colors duration-300" />
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>
      </div>
      
      {/* Bottom CTA Banner */}
      <section className="mt-12 py-16 bg-[#042F2E] text-white text-center border-t border-teal-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
            Institutional CSR & <span className="text-orange-400">Compliance Desk</span>
          </h2>
          <p className="text-teal-100/90 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Ashamei Foundation maintains strict compliance with Section 135 of the Companies Act, providing corporate partners with customized project architecture, third-party social audits, and timely utilization certificates.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-4">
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

export default ProgramDetail;
