import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ScrollRevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

const ScrollReveal = ({ children, delay = 0, className = '' }: ScrollRevealProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isWaiting, setIsWaiting] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof window.matchMedia !== 'function' || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(max-width: 767px)').matches) return;
    // Content is always visible. Animate only sections that start below the fold,
    // so headings and LCP images never wait for an observer or entrance animation.
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    setIsWaiting(true);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsWaiting(false);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px 40px 0px' }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay * 150}ms` }}
      className={`motion-safe:transition-transform motion-safe:duration-500 ease-out ${
        isWaiting
          ? 'motion-safe:translate-y-4'
          : 'translate-y-0'
      } ${className}`}
    >
      {children}
    </div>
  );
};

export default ScrollReveal;
