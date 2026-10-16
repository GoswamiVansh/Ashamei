import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Heart, IndianRupee, Leaf, Users, type LucideIcon } from 'lucide-react';
import type { Program } from '../types';
import { getCardStackDepth, getCardStackGeometry, getCardStackProgress, getCardStackTailSpace, type CardStackGeometry } from '../utils/cardStack';
import ResponsiveImage from './ResponsiveImage';
import { pillarPresentation } from '../utils/pillarPresentation';
import '../styles/activity-stack.css';

const railLabels: Record<string, string> = {
  'health-sector': 'Healthcare',
  'research-development-education': 'Research & education',
  'livelihood-financial-inclusion': 'Livelihoods',
  'csr-activities': 'CSR partnerships',
  'financial-assistance': 'Financial assistance',
};

const railIcons: LucideIcon[] = [Heart, BookOpen, Leaf, Users, IndianRupee];

// Banner subjects sit on the right; retain them when the artwork fills a tall card.
const bannerPositions: Record<string, string> = {
  'health-sector': '85% center',
  'research-development-education': '78% center',
  'livelihood-financial-inclusion': '74% center',
  'csr-activities': '76% center',
  'financial-assistance': '74% center',
};

const titleAccents: Record<string, string> = {
  'health-sector': 'Sector',
  'research-development-education': 'Education',
  'livelihood-financial-inclusion': 'Social Empowerment',
  'csr-activities': 'Responsibility (CSR)',
  'financial-assistance': 'Micro-Grants',
};

function ProgressStep({ index, count, label, progress }: { index: number; count: number; label: string; progress: MotionValue<number> }) {
  const checkpoint = index / Math.max(1, count - 1);
  const Icon = railIcons[index] || Leaf;
  const active = useTransform(progress, value => Math.min(count - 1, Math.max(0, Math.round(value * Math.max(0, count - 1)))) === index);
  const color = useTransform(active, value => value ? '#b8510b' : '#153e39');
  const backgroundColor = useTransform(active, value => value ? '#f8eadb' : '#eeefe6');
  const arrowOpacity = useTransform(active, value => value ? 1 : 0);
  const numberOpacity = useTransform(active, value => value ? 0 : 1);
  const fontWeight = useTransform(active, value => value ? 650 : 500);
  return (
    <motion.div className="thematic-rail-step" style={{ top: `${checkpoint * 100}%`, color, fontWeight }}>
      <motion.span className="thematic-rail-number" style={{ opacity: numberOpacity }}>{String(index + 1).padStart(2, '0')}</motion.span>
      <motion.span className="thematic-rail-icon" style={{ backgroundColor }}><Icon size={24} strokeWidth={1.5} /></motion.span>
      <span className="thematic-rail-label">{label}</span>
      <motion.span className="thematic-rail-arrow" style={{ opacity: arrowOpacity }}><ArrowUpRight size={18} /></motion.span>
    </motion.div>
  );
}

function ThematicLandscape() {
  return <div className="thematic-landscape" aria-hidden="true" />;
}

function ProgressRail({ programs, progress }: { programs: Program[]; progress: MotionValue<number> }) {
  const top = useTransform(progress, value => `${value * 100}%`);
  const number = useTransform(progress, value => String(Math.round(value * Math.max(0, programs.length - 1)) + 1).padStart(2, '0'));
  return (
    <div className="thematic-rail" aria-hidden="true">
      <div className="thematic-rail-track">
        <motion.span className="thematic-rail-fill" style={{ scaleY: progress }} />
      </div>
      <div className="thematic-rail-steps">
        {programs.map((program, index) => <ProgressStep key={program.id} index={index} count={programs.length} label={railLabels[program.slug] || program.title} progress={progress} />)}
        <motion.span className="thematic-rail-marker" style={{ top }}><motion.span>{number}</motion.span></motion.span>
      </div>
    </div>
  );
}

function StackPillar({ program, index, count, position, geometry, pinTop, reducedMotion }: {
  program: Program; index: number; count: number; position: MotionValue<number>;
  geometry: MotionValue<CardStackGeometry>; pinTop: number; reducedMotion: boolean;
}) {
  const depth = useTransform(() => reducedMotion ? 0 : getCardStackDepth(index, position.get(), geometry.get()));
  const scale = useTransform(depth, value => 1 - Math.min(value, 4) * 0.025);
  const shade = useTransform(depth, value => Math.min(value, 4) * 0.035);
  const accent = titleAccents[program.slug];
  const hasAccent = accent && program.title.endsWith(accent);
  const presentation = pillarPresentation[program.slug];

  return (
    <article
      className="pillar-stack-card"
      data-pillar-panel=""
      style={{ '--stack-top': `${pinTop}px`, '--stack-order': index + 1 } as CSSProperties}
    >
      <motion.div className="pillar-stack-surface" data-pillar-reveal="" style={{ scale }}>
        <Link to={'/programs/' + program.slug} aria-label={'Explore ' + program.title} className="pillar-stack-image group">
          <ResponsiveImage
            src={presentation ? `/pillar-banners/${presentation.banner}-1600.webp` : program.image}
            srcSet={presentation ? [640, 960, 1600, 2048].map(width => `/pillar-banners/${presentation.banner}-${width}.webp ${width}w`).join(', ') : undefined}
            alt={presentation?.bannerAlt || program.title + ' community work'}
            width={presentation ? 2048 : 800} height={presentation ? 683 : 600}
            sizes={presentation ? '(min-width: 768px) 1900px, 180vw' : '(min-width: 768px) 43vw, calc(100vw - 60px)'}
            style={{ objectPosition: presentation ? bannerPositions[program.slug] : 'center' }}
            loading="lazy" decoding="async" className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out motion-reduce:transform-none"
          />
          <span aria-hidden="true" className="pillar-stack-image-shade" />
          <span aria-hidden="true" className="pillar-stack-number">{String(index + 1).padStart(2, '0')}<span> / {String(count).padStart(2, '0')}</span></span>
          <span className="pillar-stack-image-caption" aria-hidden="true"><span>Rooted in communities</span><span>Built for lasting change <ArrowUpRight size={18} /></span></span>
        </Link>
        <div className="pillar-stack-content">
          <div>
            <div className="pillar-stack-meta">
              <span className="pillar-stack-category">{program.category}</span>
              {!!program.impact?.length && <span className="pillar-stack-impact">{program.impact[0].value} {program.impact[0].metric}</span>}
            </div>
            <h3 className="pillar-stack-title"><Link to={'/programs/' + program.slug}>
              {hasAccent ? <>{program.title.slice(0, -accent.length)}<span className="pillar-stack-title-accent">{accent}</span></> : program.title}
            </Link></h3>
            <p className="pillar-stack-description">{program.shortDescription}</p>
            <div className="pillar-stack-interventions">
              <p className="pillar-stack-list-label">Key field interventions</p>
              <ul>
                {program.activities.slice(0, 3).map((activity, activityIndex) => (
                  <li key={activity}><span className="pillar-stack-list-number" aria-hidden="true">{String(activityIndex + 1).padStart(2, '0')}</span><span>{activity}</span></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="pillar-stack-footer">
            <Link to={'/programs/' + program.slug} className="pillar-stack-link" aria-label={'Explore ' + program.title}><span>Explore this area</span><span className="pillar-stack-link-arrow" aria-hidden="true"><ArrowUpRight size={20} /></span></Link>
          </div>
        </div>
        <motion.span aria-hidden="true" className="pillar-stack-depth" style={{ opacity: shade }} />
      </motion.div>
    </article>
  );
}

const ActivityTimeline = ({ programs }: { programs: Program[] }) => {
  const ref = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const mobileRailRef = useRef<HTMLDivElement>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const [headerHeight, setHeaderHeight] = useState(88);
  const [tailSpace, setTailSpace] = useState(12);
  const [sidebarSpace, setSidebarSpace] = useState(12);
  const [layout, setLayout] = useState<CardStackGeometry>(() => getCardStackGeometry([], 800, 72, 80, 12));
  const geometry = useMotionValue(layout);
  const height = useMotionValue(1);
  const viewport = useMotionValue(800);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'], trackContentSize: true });
  // Keep signed coordinates so the rail starts at zero before the first card pins.
  const position = useTransform(() => scrollYProgress.get() * (height.get() + viewport.get()) - viewport.get());
  const railProgress = useTransform(() => getCardStackProgress(position.get(), geometry.get()));

  useEffect(() => {
    const stack = ref.current;
    if (!stack) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const cards = [...stack.querySelectorAll<HTMLElement>('[data-pillar-panel]')];
        const viewportHeight = window.innerHeight;
        viewport.set(viewportHeight);
        const gap = parseFloat(getComputedStyle(stack).rowGap) || 80;
        const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 72;
        setHeaderHeight(headerHeight);
        const next = getCardStackGeometry(cards.map(card => card.offsetHeight), viewportHeight, headerHeight, gap, window.innerWidth < 768 ? 8 : 12);
        const intro = introRef.current;
        const sidebar = intro && getComputedStyle(intro).position === 'sticky'
          ? intro : mobileRailRef.current?.querySelector<HTMLElement>('.thematic-rail');
        const sidebarTop = sidebar ? parseFloat(getComputedStyle(sidebar).top) || 0 : 0;
        // The card's hold belongs inside the stack; the taller sidebar's extra
        // boundary belongs outside it, so both release together after the hold.
        const nextTail = reducedMotion ? 12 : Math.ceil(getCardStackTailSpace(next, 0, 0, Math.min(96, viewportHeight * .1)));
        const nextSidebarSpace = reducedMotion ? 0 : Math.ceil(getCardStackTailSpace(next, sidebar?.offsetHeight || 0, sidebarTop));
        setTailSpace(previous => previous === nextTail ? previous : nextTail);
        setSidebarSpace(previous => previous === nextSidebarSpace ? previous : nextSidebarSpace);
        height.set(stack.offsetHeight);
        geometry.set(next);
        setLayout(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stack);
    if (introRef.current) observer.observe(introRef.current);
    const mobileRail = mobileRailRef.current?.querySelector('.thematic-rail');
    if (mobileRail) observer.observe(mobileRail);
    stack.querySelectorAll('[data-pillar-panel]').forEach(card => observer.observe(card));
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [programs, geometry, height, viewport, reducedMotion]);

  return (
    <section className="thematic-section" id="thematic-areas" aria-labelledby="thematic-heading" style={{ '--thematic-header-height': `${headerHeight}px`, '--sidebar-tail-space': `${sidebarSpace}px` } as CSSProperties}>
      <div className="thematic-layout">
        <div ref={introRef} className="thematic-intro">
          <ThematicLandscape />
          <p className="thematic-eyebrow"><span />Direct interventions</p>
          <h2 id="thematic-heading">Our Thematic Areas <span className="thematic-title-accent"><span>&amp;</span> Field Operations</span></h2>
          <p className="thematic-description">We implement structured, community-centered programs across healthcare, applied research, sustainable livelihoods, institutional CSR, and micro-grants.</p>
          <div className="thematic-desktop-progress"><ProgressRail programs={programs} progress={railProgress} /></div>
        </div>
        <div className="thematic-deck">
          <div ref={mobileRailRef} className="thematic-mobile-progress"><ProgressRail programs={programs} progress={railProgress} /></div>
          <div ref={ref} className={`pillar-stack${reducedMotion ? ' pillar-stack-reduced' : ''}`} data-pillar-timeline="" data-stack-mode={layout.pinTop < 0 ? 'tall-cards' : 'fitted'} style={{ '--stack-tail-space': `${tailSpace}px` } as CSSProperties}>
            {programs.map((program, index) => (
              <StackPillar key={program.id} program={program} index={index} count={programs.length} position={position} geometry={geometry} pinTop={layout.pinTop + index * layout.peek} reducedMotion={reducedMotion} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ActivityTimeline;
