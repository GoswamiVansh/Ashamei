import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionStyle } from 'framer-motion';
import type { Swiper as SwiperType } from 'swiper';
import { getReelsLayout, getReelsHeadingLayout, getReelsVisibility, getReelsEntranceTarget, type ReelsLayout } from '../utils/reelsLayout';
import '../styles/reels-experience.css';

interface Props {
  children: ReactNode;
  swiperRef: RefObject<SwiperType | null>;
  swiperReady: number;
  reducedMotion: boolean | null;
  count: number;
  activeIndex: number;
  onTransformingChange: (transforming: boolean) => void;
}

export default function ReelsEntranceLayout({ children, swiperRef, swiperReady, reducedMotion, count, activeIndex, onTransformingChange }: Props) {
  const regionRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const storiesRef = useRef<HTMLSpanElement>(null);
  const createRef = useRef<HTMLSpanElement>(null);
  const changeRef = useRef<HTMLElement>(null);
  const animationFrame = useRef(0);
  const entranceAnimation = useRef<{ stop: () => void } | null>(null);
  const modeFrame = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const transforming = useRef(false);
  const width = useMotionValue(1120);
  const height = useMotionValue(640);
  const regionHeight = useMotionValue(720);
  const viewportHeight = useMotionValue(720);
  const desktop = useMotionValue(0);
  const entrance = useMotionValue(reducedMotion ? 1 : 0);
  const wordWidths = useMotionValue<readonly number[]>([]);
  const { scrollYProgress } = useScroll({ target: regionRef, offset: ['start end', 'end start'], trackContentSize: true });
  const visibility = useTransform(() => getReelsVisibility(scrollYProgress.get(), regionHeight.get(), viewportHeight.get()));
  const progress = useTransform(() => {
    if (reducedMotion) return 1;
    const value = Math.max(0, Math.min(1, entrance.get()));
    return value < 0.0001 ? 0 : value > 0.9999 ? 1 : value;
  });
  // Wait until the visitor is on this section, from either direction.
  // Scroll only starts/reverses the animation; it never holds an arrival at
  // partial progress. Reversals continue from the current rendered position.
  useEffect(() => {
    if (reducedMotion) {
      entrance.set(1);
      return;
    }
    let expanded = false;
    const update = (visibleFraction: number) => {
      const next = getReelsEntranceTarget(visibleFraction, expanded);
      if (next === expanded && entranceAnimation.current) return;
      if (next === expanded && entrance.get() === Number(next)) return;
      expanded = next;
      entranceAnimation.current?.stop();
      const target = Number(next);
      entranceAnimation.current = animate(entrance, target, {
        duration: (next ? 2.8 : 1.1) * Math.abs(target - entrance.get()),
        ease: [0.22, 1, 0.36, 1],
        onComplete: () => { entranceAnimation.current = null; },
      });
    };
    const unsubscribe = visibility.on('change', update);
    update(visibility.get());
    return () => {
      unsubscribe();
      entranceAnimation.current?.stop(); entranceAnimation.current = null;
    };
  }, [reducedMotion, visibility, entrance]);

  const layout = useTransform(() => getReelsLayout(width.get(), height.get(), progress.get()));
  const baseLayout = useTransform(() => getReelsLayout(width.get(), height.get(), 1));
  const useMetric = (key: keyof ReelsLayout) => useTransform(layout, value => value[key]);
  const fontSize = useMetric('font');
  const heading = useTransform(() => getReelsHeadingLayout(width.get(), height.get(), progress.get(), wordWidths.get()));
  const useWordStyle = (index: number) => ({
    x: useTransform(heading, value => value.words[index].x),
    y: useTransform(heading, value => value.words[index].y),
    scale: useTransform(heading, value => value.words[index].scale),
  });
  const storiesStyle = useWordStyle(0), createStyle = useWordStyle(1), changeStyle = useWordStyle(2);
  const eyebrowX = useTransform(heading, value => value.eyebrowX);
  const eyebrowY = useTransform(heading, value => value.eyebrowY);
  const descriptionY = useTransform(heading, value => value.descriptionY);
  const descriptionOpacity = useTransform(heading, value => value.descriptionOpacity);
  const indicatorsTop = useMetric('indicatorsTop');
  const galleryX = useMetric('galleryX'), galleryWidth = useMetric('galleryWidth'), galleryTop = useMetric('galleryTop');
  const trackX = useMetric('trackX');
  const cardWidth = useTransform(layout, value => `${value.cardWidth}px`);
  const cardHeight = useTransform(layout, value => `${value.cardHeight}px`);
  const galleryHeight = useTransform(layout, value => value.cardHeight + 36);
  const slideWidth = useTransform(baseLayout, value => `${value.cardWidth}px`);
  const slideHeight = useTransform(baseLayout, value => `${value.cardHeight}px`);
  const stepOffset = useTransform(() => {
    const current = layout.get(), base = baseLayout.get();
    return `${current.cardWidth + current.gap - base.cardWidth - base.gap}px`;
  });
  const decorationOpacity = useTransform(progress, [0, 0.8, 1], [1, 0.2, 0.06]);

  const syncGallery = () => {
    cancelAnimationFrame(animationFrame.current);
    animationFrame.current = requestAnimationFrame(() => {
      const swiper = swiperRef.current;
      const gallery = galleryRef.current;
      if (!swiper || swiper.destroyed || !gallery) return;
      const base = baseLayout.get();
      // Only viewport/data changes remeasure Swiper. Animation frames change
      // inner card visuals and track transforms without touching loop geometry.
      gallery.style.setProperty('--reel-slide-width', `${base.cardWidth}px`);
      gallery.style.setProperty('--reel-slide-height', `${base.cardHeight}px`);
      swiper.params.spaceBetween = desktop.get() ? base.gap : -28;
      swiper.update();
    });
  };
  const notifyTransforming = (next: boolean) => {
    if (next !== transforming.current) {
      transforming.current = next;
      cancelAnimationFrame(modeFrame.current);
      // Motion values can be recalculated during a React render (for example
      // after a resize). Notify the parent outside that render, once per phase.
      modeFrame.current = requestAnimationFrame(() => {
        if (frameRef.current) frameRef.current.dataset.transforming = String(next);
        onTransformingChange?.(next);
      });
    }
  };
  useMotionValueEvent(progress, 'change', value => {
    clearTimeout(settleTimer.current);
    const moving = value > 0 && value < 1;
    notifyTransforming(moving);
    // A visitor may stop halfway through the scroll return. Resume rotation
    // when the geometry settles there, rather than waiting for an endpoint.
    if (moving) settleTimer.current = setTimeout(() => notifyTransforming(false), 200);
  });
  useEffect(() => () => { cancelAnimationFrame(modeFrame.current); clearTimeout(settleTimer.current); }, []);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const media = window.matchMedia('(min-width: 1024px) and (min-height: 640px)');
    const measure = () => {
      desktop.set(media.matches && !reducedMotion ? 1 : 0);
      width.set(frame.clientWidth);
      height.set(frame.clientHeight);
      regionHeight.set(regionRef.current?.clientHeight || frame.clientHeight);
      viewportHeight.set(window.innerHeight);
      const measured = [storiesRef.current, createRef.current, changeRef.current].map(word => word?.offsetWidth || 0);
      if (measured.every(Boolean) && measured.some((value, index) => value !== wordWidths.get()[index])) wordWidths.set(measured);
      syncGallery();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    [storiesRef.current, createRef.current, changeRef.current].forEach(word => { if (word) observer.observe(word); });
    if (regionRef.current) observer.observe(regionRef.current);
    window.addEventListener('resize', measure);
    media.addEventListener('change', measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); media.removeEventListener('change', measure); cancelAnimationFrame(animationFrame.current); };
  }, [reducedMotion]);

  useEffect(syncGallery, [count, swiperReady]);

  return (
    <div ref={regionRef} className={`reels-entrance-region${reducedMotion ? ' reels-reduced-motion' : ''}`}>
      <div className="reels-stage">
        <motion.div ref={frameRef} className="reels-frame" style={{ '--reels-progress': progress } as MotionStyle}>
          <motion.div className="reels-decor" aria-hidden="true" style={{ opacity: decorationOpacity }}>
            <div className="reels-decor__disc" /><div className="reels-decor__ring" />
            <svg className="reels-decor__branch" viewBox="0 0 130 250" fill="none">
              <path d="M100 245C44 161 90 90 48 8M71 142C37 143 21 124 14 108C47 107 64 117 71 142ZM73 98C98 85 111 65 110 44C79 57 69 77 73 98ZM63 61C31 53 18 34 17 13C48 21 59 38 63 61ZM77 185C101 171 115 149 117 126C84 140 76 160 77 185Z" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </motion.div>

          <div className="reels-intro">
            <motion.p className="reels-eyebrow" style={{ x: eyebrowX, y: eyebrowY }}>Reels <span /></motion.p>
            <motion.h2 id="initiatives-heading" className="reels-heading" style={{ fontSize }}>
              <motion.span ref={storiesRef} style={storiesStyle}>Stories</motion.span>{' '}
              <motion.span ref={createRef} style={createStyle}>That Create</motion.span>{' '}
              <motion.em ref={changeRef} style={changeStyle}>Change</motion.em>
            </motion.h2>
            <motion.p className="reels-description" style={{ y: descriptionY, opacity: descriptionOpacity }}>
              Short stories. Real people.<br />{' '}Lasting impact. Watch glimpses of our work across communities, on the ground.
            </motion.p>
          </div>
          <motion.div className="reels-indicators" style={{ top: indicatorsTop }} aria-label={`Reel ${activeIndex + 1} of ${count}`}>
            {Array.from({ length: Math.min(count, 6) }, (_, index) => <span key={index} className={index === activeIndex % 6 ? 'is-active' : ''} />)}
          </motion.div>

          <motion.div ref={galleryRef} className="reels-gallery" style={{ x: galleryX, top: galleryTop, width: galleryWidth, height: galleryHeight, '--reel-card-width': cardWidth, '--reel-card-height': cardHeight, '--reel-slide-width': slideWidth, '--reel-slide-height': slideHeight, '--reel-step-offset': stepOffset } as MotionStyle}>
            <motion.div className="reels-gallery-track" style={{ x: trackX, width }}>{children}</motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
