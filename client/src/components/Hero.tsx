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
    <div className="px-4 py-4 sm:px-5 sm:py-5 xl:py-6 hover:bg-white/[0.04] transition-colors duration-300 flex flex-col justify-center">
      <div className="text-2xl sm:text-3xl xl:text-4xl font-semibold text-white tracking-tight leading-none">
        {displayValue}
      </div>
      <div className="text-xs sm:text-sm text-gray-300 font-medium leading-snug mt-1.5">
        {label}
      </div>
      {sublabel && (
        <div className="text-[11px] text-gray-400 font-normal mt-0.5 line-clamp-1">
          {sublabel}
        </div>
      )}
    </div>
  );
};

const Hero = () => {
  return (
    <section className="relative min-h-[90vh] flex items-center pt-36 sm:pt-44 lg:pt-48 pb-20 sm:pb-24 overflow-hidden bg-[#042F2E]">
      {/* Background Banner Image with Subtle Dark Vignette */}
      <div className="absolute inset-0 z-0">
        <img
          src="/hero-banner.png"
          alt="Ashamei Foundation Community Impact"
          className="w-full h-full object-cover object-center scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#031e1d]/95 via-[#042F2E]/85 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#042F2E] via-transparent to-black/50" />
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full flex flex-col lg:flex-row items-center justify-between">
        
        {/* Left Column: Title, Subtitle, Quick Facts & Buttons */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="lg:w-7/12 max-w-3xl space-y-8 lg:pr-12"
        >
          {/* Main Title */}
          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-white leading-[1.08] tracking-tight">
              Direct Community Interventions Across <span className="text-orange-400">India.</span>
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl text-teal-100/90 font-normal leading-relaxed max-w-2xl">
              We operate field clinics, rural learning centers, and revolving micro-grants in 35+ districts. Built for sustainable self-reliance with zero middlemen.
            </p>
          </div>

          {/* Key Quick Facts Bar */}
          <div className="grid grid-cols-3 gap-4 pt-2 max-w-xl pb-2 border-y border-white/15 py-4">
            <div>
              <div className="text-2xl sm:text-3xl font-black text-orange-400">50+</div>
              <div className="text-xs text-teal-200 font-medium">Primary Clinics</div>
            </div>
            <div className="border-l border-white/15 pl-4">
              <div className="text-2xl sm:text-3xl font-black text-white">₹42Cr+</div>
              <div className="text-xs text-teal-200 font-medium">Grants Disbursed</div>
            </div>
            <div className="border-l border-white/15 pl-4">
              <div className="text-2xl sm:text-3xl font-black text-white">100%</div>
              <div className="text-xs text-teal-200 font-medium">Direct Allocation</div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link
              to="/programs"
              className="group flex items-center gap-3 bg-orange-500 hover:bg-orange-600 text-white font-extrabold px-8 py-4 rounded-xl shadow-xl transition-all text-base tracking-wide"
            >
              <span>Explore Our 5 Core Pillars</span>
              <svg
                className="w-5 h-5 group-hover:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>

            <Link
              to="/donate"
              className="flex items-center gap-2.5 bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-4 rounded-xl border border-white/25 backdrop-blur-md transition-all text-base"
            >
              <span>Support Field Operations</span>
              <span className="text-orange-400">❤️</span>
            </Link>
          </div>
        </motion.div>

        {/* Mobile/Tablet Corner Stats Panel (Displayed below on smaller viewports) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="lg:hidden w-48 sm:w-52 mx-auto mt-10 rounded-3xl border border-white/15 bg-black/40 backdrop-blur-2xl shadow-2xl overflow-hidden divide-y divide-white/10"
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
      </div>

      {/* Desktop Flush-Right Corner Stats Panel (Attached directly to right edge, half-width) */}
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
    </section>
  );
};

export default Hero;
