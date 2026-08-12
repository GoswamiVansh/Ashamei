import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { Program } from '../types';

interface ProgramCardProps {
  program: Program;
  index: number;
}

const ProgramCard = ({ program, index }: ProgramCardProps) => {
  const formattedIndex = (index + 1).toString().padStart(2, '0');
  const navigate = useNavigate();

  const handleCardClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button')) {
      return;
    }
    navigate(`/programs/${program.slug}`);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: index * 0.1 }}
      onClick={handleCardClick}
      className="group relative bg-white rounded-3xl border border-gray-200/80 p-6 sm:p-8 md:p-10 shadow-lg hover:shadow-2xl hover:border-orange-300/80 transition-all duration-500 overflow-hidden cursor-pointer"
    >
      {/* Subtle top accent bar */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-orange-500 via-amber-500 to-teal-700 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Large background watermark number */}
      <div className="absolute right-6 top-4 text-8xl sm:text-9xl font-black text-gray-100/60 pointer-events-none select-none tracking-tighter z-0 group-hover:text-orange-50/80 transition-colors">
        {formattedIndex}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Column: Big Related Photo to Content */}
        <div className="lg:col-span-6">
          <div className="relative rounded-2xl overflow-hidden aspect-[16/11] shadow-md border border-gray-100 bg-gray-100">
            <img
              src={program.image}
              alt={`${program.title} community work`}
              className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-700 ease-out"
              loading="lazy"
            />
            {/* Dark gradient overlay for badge readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-80 group-hover:opacity-70 transition-opacity" />

            {/* Top-left category tag */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#042F2E] text-xs font-bold uppercase tracking-wider shadow-sm border border-white/40">
                Pillar #{formattedIndex} • {program.category}
              </span>
            </div>

            {/* Bottom impact metric overlay */}
            {program.impact && program.impact.length > 0 && (
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between bg-white/95 backdrop-blur-md px-5 py-3 rounded-xl shadow-lg border border-white/60">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center text-xl font-bold flex-shrink-0">
                    {program.icon}
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Measurable Outcome
                    </div>
                    <div className="text-sm font-semibold text-gray-800">
                      {program.impact[0].metric}
                    </div>
                  </div>
                </div>
                <div className="text-2xl font-black text-orange-600 tracking-tight pl-2">
                  {program.impact[0].value}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Overall Content with Read More Link */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            {/* Header Badge */}
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-orange-600">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              <span>Core Program {formattedIndex}</span>
            </div>

            {/* Title */}
            <h3 className="text-2xl sm:text-3xl font-black text-[#042F2E] tracking-tight group-hover:text-orange-600 transition-colors duration-300 flex items-center gap-3">
              <span>{program.title}</span>
            </h3>

            {/* Short Description */}
            <p className="text-gray-600 text-base sm:text-lg leading-relaxed font-normal">
              {program.shortDescription}
            </p>

            {/* Key Activities Checklist */}
            <div className="pt-2 space-y-2.5 border-t border-gray-100">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 block mb-3">
                Key Interventions & Field Activities:
              </span>
              {program.activities.slice(0, 3).map((act, actIndex) => (
                <div key={actIndex} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-teal-50 border border-teal-200 text-[#042F2E] flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                    ✓
                  </div>
                  <span className="text-sm text-gray-700 leading-snug">{act}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Links: Read More & Donate */}
          <div className="pt-6 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
            <Link
              to={`/programs/${program.slug}`}
              className="inline-flex items-center gap-2 bg-[#042F2E] hover:bg-orange-600 text-white font-bold px-6 py-3.5 rounded-xl shadow-md hover:shadow-lg transition-all text-sm tracking-wide group/btn"
            >
              <span>Read Full Program Details</span>
              <motion.svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                whileHover={{ x: 4 }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </motion.svg>
            </Link>

            <Link
              to="/donate"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-600 hover:text-orange-600 transition-colors px-3 py-2 rounded-lg hover:bg-orange-50/60"
            >
              <span>Support This Pillar</span>
              <span className="text-orange-500">→</span>
            </Link>
          </div>
        </div>
      </div>
    </motion.article>
  );
};

export default ProgramCard;
