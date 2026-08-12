import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import type { Program } from '../types';

/* ─── shared animation config ─── */
const EASE = [0.22, 1, 0.36, 1] as const;

/*
 * Row orchestrator — the SINGLE parent that controls when the
 * entire activity becomes visible.  Children use `variants` and
 * inherit the `hidden` / `visible` state from this parent via
 * `staggerChildren`, so nothing can appear before the parent
 * enters the viewport.
 *
 * index === 0  → visible immediately on load (no whileInView gate)
 * index  > 0   → hidden until the row scrolls into view
 */
const rowVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      /* orchestrate children one after another */
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

/* ─── child variants (no individual `whileInView`, they inherit) ─── */
const circleVariants = {
  hidden: { opacity: 0, scale: 0.5 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.6, ease: EASE },
  },
};

const connectorVariants = {
  hidden: { opacity: 0, scaleX: 0 },
  visible: {
    opacity: 1,
    scaleX: 1,
    transition: { duration: 0.5, ease: EASE },
  },
};

const imageVariants = {
  hidden: { opacity: 0, x: -40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.7, ease: EASE },
  },
};

const contentVariants = {
  hidden: { opacity: 0, x: 40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.7, ease: EASE },
  },
};

const mobileImageVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: EASE },
  },
};

const mobileContentVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: EASE },
  },
};

/* ─── single activity row ─── */
interface ActivityRowProps {
  program: Program;
  index: number;
}

const ActivityRow = ({ program, index }: ActivityRowProps) => {
  const formattedIndex = (index + 1).toString().padStart(2, '0');
  const isFirst = index === 0;
  const navigate = useNavigate();

  const handleRowClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button')) {
      return;
    }
    navigate(`/programs/${program.slug}`);
  };

  return (
    <motion.div
      className="relative cursor-pointer"
      onClick={handleRowClick}
      variants={rowVariants}
      initial={isFirst ? 'visible' : 'hidden'}
      whileInView="visible"
      viewport={{
        once: true,
        amount: 0.1,
        margin: '0px 0px 0px 0px',
      }}
    >
      {/* ─── DESKTOP / TABLET: 3‑column grid ─── */}
      <div className="hidden md:grid md:grid-cols-[1fr_80px_1fr] lg:grid-cols-[1fr_100px_1fr] items-stretch gap-0">
        {/* LEFT — Image */}
        <motion.div variants={imageVariants} className="pr-6 lg:pr-10 h-full flex flex-col justify-center">
          <div className="relative rounded-3xl overflow-hidden h-full w-full min-h-[380px] shadow-xl border border-gray-100 bg-gray-100 group flex-grow">
            <img
              src={program.image}
              alt={`${program.title} community work`}
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            
            {/* Top-left badge */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#042F2E] text-xs font-bold uppercase tracking-wider shadow-sm border border-white/40">
                Pillar #{formattedIndex}
              </span>
            </div>
          </div>
        </motion.div>

        {/* CENTER — Timeline milestone */}
        <div className="flex flex-col items-center justify-start pt-4">
          {/* Numbered circle */}
          <motion.div
            variants={circleVariants}
            className="relative z-10 w-12 h-12 rounded-full bg-orange-500 text-white flex items-center justify-center font-black text-sm shadow-lg shadow-orange-500/30 border-[3px] border-white ring-2 ring-orange-200"
          >
            {formattedIndex}
          </motion.div>

          {/* Horizontal connector pointing right toward card */}
          <motion.div
            variants={connectorVariants}
            className="mt-4 flex items-center self-end"
            style={{ originX: 0 }}
          >
            <div className="w-6 lg:w-8 h-[2px] bg-orange-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-orange-400 -ml-px" />
          </motion.div>
        </div>

        {/* RIGHT — Content card */}
        <motion.div variants={contentVariants} className="pl-2 lg:pl-4 h-full flex flex-col justify-center">
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 sm:p-8 lg:p-9 shadow-lg hover:shadow-2xl hover:border-orange-300/80 transition-all duration-500 group h-full flex flex-col justify-between">
            <div>
              {/* Top Category & Impact Pill (Small icon removed as requested) */}
              <div className="flex items-center justify-between gap-2 mb-3.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/60 text-orange-700 text-xs font-extrabold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                  {program.category}
                </span>
                {program.impact && program.impact.length > 0 && (
                  <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-md border border-teal-100">
                    {program.impact[0].value} {program.impact[0].metric}
                  </span>
                )}
              </div>

              {/* Title */}
              <h3 className="text-2xl lg:text-3xl font-black text-[#042F2E] tracking-tight mb-3 group-hover:text-orange-600 transition-colors duration-300">
                {program.title}
              </h3>

              {/* Short Description */}
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-5 font-normal">
                {program.shortDescription}
              </p>

              {/* Key Field Activities Checklist */}
              <div className="space-y-2.5 mb-6 pt-3 border-t border-gray-100/80">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400 block">
                  Key Field Interventions:
                </span>
                <ul className="space-y-2">
                  {program.activities.slice(0, 3).map((act, actIndex) => (
                    <li key={actIndex} className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-700 leading-snug">
                      <span className="w-4 h-4 rounded-full bg-teal-50 text-[#042F2E] border border-teal-200 flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">
                        ✓
                      </span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Bottom Button Bar */}
            <div className="mt-auto pt-5 border-t border-gray-100/80 flex items-center gap-3 sm:gap-4">
              <Link
                to="/donate"
                className="flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-4 sm:px-5 py-3 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 text-xs sm:text-sm group/btn text-center"
              >
                <span>Donate Now</span>
                <span className="group-hover/btn:translate-x-0.5 transition-transform">♥</span>
              </Link>

              <Link
                to={`/programs/${program.slug}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#042F2E] hover:bg-teal-900 text-white font-bold px-4 sm:px-5 py-3 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 text-xs sm:text-sm group/link text-center border border-[#042F2E]"
              >
                <span>Learn More</span>
                <span className="group-hover/link:translate-x-1 transition-transform">→</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ─── MOBILE: stacked layout ─── */}
      <div className="md:hidden">
        {/* Timeline milestone — mobile */}
        <div className="flex items-center gap-3 mb-4">
          <motion.div
            variants={circleVariants}
            className="w-10 h-10 rounded-full bg-orange-500 text-white flex items-center justify-center font-black text-xs shadow-lg shadow-orange-500/30 border-[3px] border-white ring-2 ring-orange-200 flex-shrink-0"
          >
            {formattedIndex}
          </motion.div>
          <motion.div
            variants={connectorVariants}
            className="flex items-center"
            style={{ originX: 0 }}
          >
            <div className="w-6 h-[2px] bg-orange-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-orange-400 -ml-px" />
          </motion.div>
        </div>

        {/* Image — mobile */}
        <motion.div variants={mobileImageVariants} className="mb-5">
          <div className="relative rounded-3xl overflow-hidden aspect-[16/10] shadow-md border border-gray-100 bg-gray-100">
            <img
              src={program.image}
              alt={`${program.title} community work`}
              className="w-full h-full object-cover object-center"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[#042F2E] text-xs font-bold uppercase tracking-wider shadow-sm border border-white/40">
                Pillar #{formattedIndex}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Content card — mobile */}
        <motion.div variants={mobileContentVariants}>
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm flex flex-col justify-between">
            <div>
              {/* Top Category & Impact Pill (Small icon removed) */}
              <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200/60 text-orange-700 text-[11px] font-extrabold uppercase tracking-wider">
                  {program.category}
                </span>
                {program.impact && program.impact.length > 0 && (
                  <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                    {program.impact[0].value} {program.impact[0].metric}
                  </span>
                )}
              </div>

              {/* Title */}
              <h3 className="text-xl font-black text-[#042F2E] tracking-tight mb-2">
                {program.title}
              </h3>

              {/* Short Description */}
              <p className="text-gray-600 text-sm leading-relaxed mb-4">
                {program.shortDescription}
              </p>

              {/* Key Activities Checklist */}
              <div className="space-y-2 mb-5 pt-3 border-t border-gray-100/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">
                  Key Field Interventions:
                </span>
                <ul className="space-y-1.5">
                  {program.activities.slice(0, 3).map((act, actIndex) => (
                    <li key={actIndex} className="flex items-start gap-2 text-xs text-gray-700 leading-snug">
                      <span className="w-3.5 h-3.5 rounded-full bg-teal-50 text-[#042F2E] border border-teal-200 flex items-center justify-center font-bold text-[9px] flex-shrink-0 mt-0.5">
                        ✓
                      </span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-gray-100/80 flex items-center gap-2.5">
              <Link
                to="/donate"
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold px-3 py-2.5 rounded-xl shadow-md text-xs text-center"
              >
                <span>Donate Now</span>
                <span>♥</span>
              </Link>

              <Link
                to={`/programs/${program.slug}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#042F2E] text-white font-bold px-3 py-2.5 rounded-xl shadow-md text-xs text-center border border-[#042F2E]"
              >
                <span>Learn More</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

/* ─── main timeline wrapper ─── */
interface ActivityTimelineProps {
  programs: Program[];
}

const ActivityTimeline = ({ programs }: ActivityTimelineProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  /* track scroll progress across the entire timeline container */
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 80%', 'end 60%'],
  });

  /* map scroll progress to the timeline line height (scaleY 0→1) */
  const lineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div ref={containerRef} className="relative">
      {/* ─── Animated vertical timeline line (desktop only) ─── */}
      <div className="hidden md:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 pointer-events-none z-0">
        {/* Background track */}
        <div className="w-[2px] h-full bg-gray-200/60 rounded-full" />
        {/* Animated fill */}
        <motion.div
          className="absolute top-0 left-0 w-[2px] h-full bg-gradient-to-b from-orange-400 via-orange-500 to-[#042F2E] rounded-full"
          style={{
            scaleY: lineScaleY,
            transformOrigin: 'top',
          }}
        />
      </div>

      {/* ─── Animated vertical line (mobile) ─── */}
      <div className="md:hidden absolute left-[19px] top-0 bottom-0 pointer-events-none z-0">
        <div className="w-[2px] h-full bg-gray-200/60 rounded-full" />
        <motion.div
          className="absolute top-0 left-0 w-[2px] h-full bg-gradient-to-b from-orange-400 via-orange-500 to-[#042F2E] rounded-full"
          style={{
            scaleY: lineScaleY,
            transformOrigin: 'top',
          }}
        />
      </div>

      {/* ─── Activity rows ─── */}
      <div className="relative z-10 flex flex-col gap-16 sm:gap-20 md:gap-24 lg:gap-28">
        {programs.map((program, index) => (
          <ActivityRow key={program.id} program={program} index={index} />
        ))}
      </div>
    </div>
  );
};

export default ActivityTimeline;
