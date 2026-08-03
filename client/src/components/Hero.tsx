import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const AnimatedStatItem = ({
  target,
  suffix = '+',
  formatAsK = false,
  label,
  sublabel,
  delay = 0,
}: {
  target: number;
  suffix?: string;
  formatAsK?: boolean;
  label: string;
  sublabel?: string;
  delay?: number;
}) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number | null = null;
    const duration = 2000; // 2 seconds count up animation from 0 when page loads

    const timer = setTimeout(() => {
      const animate = (timestamp: number) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(easeOut * target);
        setCount(current);

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setCount(target);
        }
      };
      requestAnimationFrame(animate);
    }, delay);

    return () => clearTimeout(timer);
  }, [target, delay]);

  const displayValue = formatAsK && count >= 10000
    ? '10k' + suffix
    : formatAsK && count > 0
      ? `${Math.floor(count).toLocaleString()}` + suffix
      : `${count}` + suffix;

  return (
    <div className="px-2.5 py-3.5 sm:px-5 sm:py-5 xl:py-6 hover:bg-white/[0.04] transition-colors duration-300 flex flex-col justify-center text-center lg:text-left">
      <div className="text-lg sm:text-3xl xl:text-4xl font-bold sm:font-semibold text-white tracking-tight leading-none">
        {displayValue}
      </div>
      <div className="text-[11px] sm:text-sm text-gray-200 sm:text-gray-300 font-medium leading-tight sm:leading-snug mt-1 sm:mt-1.5">
        {label}
      </div>
      {sublabel && (
        <div className="text-[9px] sm:text-[11px] text-gray-400 font-normal mt-0.5 line-clamp-1">
          {sublabel}
        </div>
      )}
    </div>
  );
};

const Hero = () => {
  return (
    <section className="relative min-h-[90vh] flex items-center pt-32 sm:pt-44 lg:pt-48 pb-16 sm:pb-24 overflow-hidden bg-[#042F2E]">
      {/* Background Banner Image with Optimized Mobile Vignette */}
      <div className="absolute inset-0 z-0">
        <img
          src="/hero-banner.png"
          alt="Ashamei Foundation Community Impact"
          className="w-full h-full object-cover object-[65%_35%] sm:object-center scale-100 sm:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b sm:bg-gradient-to-r from-[#031e1d]/95 sm:from-[#031e1d]/95 via-[#042F2E]/80 sm:via-[#042F2E]/85 to-black/40 sm:to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#042F2E] via-transparent to-black/60 sm:to-black/50" />
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full flex flex-col lg:flex-row items-center justify-between">

        {/* Left Column: Title, Subtitle, Quick Facts & Buttons */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="lg:w-7/12 max-w-3xl space-y-6 sm:space-y-8 lg:pr-12 w-full"
        >
          {/* Main Title */}
          <div className="space-y-3 sm:space-y-4">
            <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-white leading-[1.12] sm:leading-[1.08] tracking-tight">
              Direct Community Interventions Across <span className="text-orange-400">India.</span>
            </h1>
            <p className="text-base sm:text-xl md:text-2xl text-teal-100/90 font-normal leading-relaxed max-w-2xl">
              {/* We operate field clinics, rural learning centers, and revolving micro-grants in 35+ districts. Built for sustainable self-reliance with zero middlemen. */}
            </p>
          </div>

          {/* Key Quick Facts Bar */}
          {/*
          <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-2 max-w-xl pb-2 border-y border-white/15 py-3.5 sm:py-4 text-center sm:text-left">
            <div>
              <div className="text-xl sm:text-3xl font-black text-orange-400">50+</div>
              <div className="text-[11px] sm:text-xs text-teal-200 font-medium leading-tight">Primary Clinics</div>
            </div>
            <div className="border-l border-white/15 pl-2 sm:pl-4">
              <div className="text-xl sm:text-3xl font-black text-white">₹42Cr+</div>
              <div className="text-[11px] sm:text-xs text-teal-200 font-medium leading-tight">Grants Disbursed</div>
            </div>
            <div className="border-l border-white/15 pl-2 sm:pl-4">
              <div className="text-xl sm:text-3xl font-black text-white">100%</div>
              <div className="text-[11px] sm:text-xs text-teal-200 font-medium leading-tight">Direct Allocation</div>
            </div>
          </div>
          */}

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4 w-full sm:w-auto">
            <Link
              to="/programs"
              className="group flex items-center justify-center gap-3 bg-orange-500 hover:bg-orange-600 text-white font-extrabold px-6 py-4 sm:px-8 rounded-xl shadow-xl transition-all text-sm sm:text-base tracking-wide text-center"
            >
              <span>Explore Our 5 Core Pillars</span>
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
              to="/donate"
              className="flex items-center justify-center gap-2.5 bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-4 sm:px-8 rounded-xl border border-white/25 backdrop-blur-md transition-all text-sm sm:text-base text-center"
            >
              <span>Support Field Operations</span>
              <span className="text-orange-400">❤️</span>
            </Link>
          </div>
        </motion.div>

        {/* Mobile/Tablet Horizontal Stats Bar (Displayed horizontally right below buttons on mobile) */}
        {/*
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="lg:hidden grid grid-cols-3 w-full max-w-md mx-auto mt-8 sm:mt-10 rounded-2xl border border-white/15 bg-black/45 backdrop-blur-2xl shadow-2xl overflow-hidden divide-x divide-white/10"
        >
          <AnimatedStatItem
            target={10000}
            formatAsK={true}
            suffix="+"
            label="Lives Impacted"
            sublabel="Beneficiaries"
            delay={100}
          />
          <AnimatedStatItem
            target={15}
            suffix="+"
            label="Health Camps"
            sublabel="Dispensaries"
            delay={250}
          />
          <AnimatedStatItem
            target={50}
            suffix="+"
            label="Education"
            sublabel="Learning Centers"
            delay={400}
          />
        </motion.div>
        */}
      </div>

      {/* Desktop Flush-Right Corner Stats Panel (Attached directly to right edge, half-width) */}
      {/*
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="hidden lg:flex flex-col absolute right-0 top-1/2 -translate-y-1/2 z-20 w-36 xl:w-40 rounded-l-3xl border-l border-y border-white/15 bg-[#042F2E]/45 backdrop-blur-2xl shadow-2xl overflow-hidden divide-y divide-white/10"
      >
        <AnimatedStatItem
          target={10000}
          formatAsK={true}
          suffix="+"
          label="Lives Impacted"
          sublabel="Direct Beneficiaries"
          delay={100}
        />
        <AnimatedStatItem
          target={15}
          suffix="+"
          label="Health Camps"
          sublabel="Mobile Dispensaries"
          delay={250}
        />
        <AnimatedStatItem
          target={50}
          suffix="+"
          label="Educational Programs"
          sublabel="Learning Centers"
          delay={400}
        />
      </motion.div>
      */}
    </section>
  );
};

export default Hero;
