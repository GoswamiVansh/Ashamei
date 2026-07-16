import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { testimonials } from '../utils/data';

const TestimonialSlider = () => {
  const [current, setCurrent] = useState(0);

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % testimonials.length);
  }, []);

  const prev = () => {
    setCurrent((prevIndex) => (prevIndex - 1 + testimonials.length) % testimonials.length);
  };

  useEffect(() => {
    const timer = setInterval(next, 7000);
    return () => clearInterval(timer);
  }, [next]);

  return (
    <section className="py-24 bg-gradient-to-b from-white via-gray-50/60 to-white relative overflow-hidden border-t border-gray-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Title */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-orange-600 bg-orange-100 px-3.5 py-1.5 rounded-full inline-block">
            Verified Outcomes
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] tracking-tight">
            Field Reports & Beneficiary Voices
          </h2>
          <div className="w-16 h-1.5 bg-orange-500 rounded-full mx-auto" />
        </div>

        {/* Testimonial Card with Framer Motion AnimatePresence */}
        <div className="relative max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-gray-200/80 p-8 sm:p-12 md:p-16 text-center transition-all min-h-[340px] flex flex-col justify-between">
          {/* Quote mark icon */}
          <div className="w-14 h-14 rounded-2xl bg-[#042F2E] text-orange-400 flex items-center justify-center mx-auto mb-6 shadow-md">
            <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
              <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
            </svg>
          </div>

          <div className="relative flex-grow flex items-center justify-center overflow-hidden py-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={current}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="space-y-6 w-full"
              >
                <p className="text-lg sm:text-2xl font-medium text-gray-800 leading-relaxed italic">
                  "{testimonials[current].quote}"
                </p>

                <div className="border-t border-gray-100 pt-6">
                  <h4 className="text-lg font-bold text-[#042F2E]">{testimonials[current].author}</h4>
                  <p className="text-xs sm:text-sm font-semibold text-orange-600 mt-0.5 uppercase tracking-wider">
                    {testimonials[current].role}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Arrow Buttons */}
          <button
            onClick={prev}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white border border-gray-200 text-gray-600 hover:text-orange-600 hover:border-orange-400 flex items-center justify-center shadow-md transition-all -ml-5 sm:-ml-6 focus:outline-none z-10"
            aria-label="Previous Testimonial"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            onClick={next}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white border border-gray-200 text-gray-600 hover:text-orange-600 hover:border-orange-400 flex items-center justify-center shadow-md transition-all -mr-5 sm:-mr-6 focus:outline-none z-10"
            aria-label="Next Testimonial"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-2.5 mt-8">
          {testimonials.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrent(index)}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                index === current ? 'w-8 bg-[#042F2E] shadow-sm' : 'w-2.5 bg-gray-300 hover:bg-gray-400'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialSlider;
