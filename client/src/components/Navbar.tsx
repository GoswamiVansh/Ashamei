import ResponsiveImage from './ResponsiveImage';
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { programs } from '../utils/data';
import { useUser } from '../context/userContext';
import { User, LogOut, Settings, FileText, LayoutDashboard, Heart, Target, Building2, Sprout, Users, ArrowUpRight } from 'lucide-react';
import resolveMediaUrl from '../utils/mediaUrl';

const aboutItems = [
  { path: '/about#mission', title: 'Our Mission', description: 'The purpose behind our work in healthcare, education, and livelihoods.', image: '/dropdown-images/about-mission.jpg', icon: Target, color: 'bg-orange-100 text-orange-500' },
  { path: '/about#our-foundation', title: 'Our Foundation', description: 'Our approach to building sustainable community institutions.', image: '/dropdown-images/about-foundation.jpg', icon: Building2, color: 'bg-teal-100 text-teal-600' },
  { path: '/about#our-values', title: 'Our Values', description: 'Compassion, transparency, and inclusion guide every initiative.', image: '/dropdown-images/about-values.jpg', icon: Sprout, color: 'bg-blue-100 text-blue-600' },
  { path: '/about#our-team', title: 'Our Team', description: 'Meet the people shaping our foundation and its work.', image: '/dropdown-images/about-team.jpg', icon: Users, color: 'bg-rose-100 text-rose-500' },
];

const headerButtonClass = 'inline-flex h-10 min-w-24 items-center justify-center rounded-lg bg-[#ff8904] px-4 text-sm font-bold leading-none text-[#042F2E] shadow-sm transition-colors hover:bg-[#ed7d00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff8904] whitespace-nowrap';
const involvementButtonClass = 'group inline-flex h-10 items-center justify-center gap-3 rounded-full border border-[#ff8904]/70 bg-[#042F2E]/95 pl-4 pr-1.5 text-sm font-bold leading-none text-white shadow-sm transition-colors hover:border-[#ff8904] hover:bg-[#063c39] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff8904] whitespace-nowrap';

const InvolvementButtonLabel = () => (
  <>
    <span>Get Involved</span>
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff8904] text-[#042F2E]" aria-hidden="true">
      <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none" strokeWidth={2.5} />
    </span>
  </>
);

const Navbar = () => {
  const [pastTop, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activitiesDropdown, setActivitiesDropdown] = useState(false);
  const [aboutDropdown, setAboutDropdown] = useState(false);
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, '') || '/';
  const hasDarkHero = ['/', '/programs', '/get-involved', '/contact', '/blogs'].includes(pathname)
    || programs.some(program => pathname === `/programs/${program.slug}`);
  const scrolled = pastTop || !hasDarkHero;
  const { user, logout } = useUser();
  const [profileDropdown, setProfileDropdown] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const activitiesRef = useRef<HTMLDivElement>(null);
  const activitiesTriggerRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const aboutTriggerRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    setHidden(false);
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        setHidden(true);
      } else {
        setHidden(false);
      }
      lastScrollY.current = currentScrollY;
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setActivitiesDropdown(false);
    setAboutDropdown(false);
    setProfileDropdown(false);
  }, [location]);

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (mobileOpen) mobileTriggerRef.current?.focus();
      else if (aboutDropdown) aboutTriggerRef.current?.querySelector('button')?.focus();
      else if (activitiesDropdown) activitiesTriggerRef.current?.querySelector('button')?.focus();
      else if (profileDropdown) profileRef.current?.querySelector('button')?.focus();
      setMobileOpen(false);
      setAboutDropdown(false);
      setActivitiesDropdown(false);
      setProfileDropdown(false);
    };
    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [mobileOpen, aboutDropdown, activitiesDropdown, profileDropdown]);

  useEffect(() => () => {
    if (activitiesTimeoutRef.current) clearTimeout(activitiesTimeoutRef.current);
    if (aboutTimeoutRef.current) clearTimeout(aboutTimeoutRef.current);
  }, []);

  // Close the avatar menu on outside click or Escape.
  useEffect(() => {
    if (!profileDropdown) return;
    const onPointerDown = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileDropdown(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileDropdown(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [profileDropdown]);

  const activitiesTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aboutTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleActivitiesEnter = () => {
    if (activitiesTimeoutRef.current) clearTimeout(activitiesTimeoutRef.current);
    if (aboutTimeoutRef.current) clearTimeout(aboutTimeoutRef.current);
    setActivitiesDropdown(true);
    setAboutDropdown(false);
  };

  const handleActivitiesLeave = () => {
    if (activitiesTimeoutRef.current) clearTimeout(activitiesTimeoutRef.current);
    activitiesTimeoutRef.current = setTimeout(() => {
      setActivitiesDropdown(false);
    }, 250);
  };

  const handleAboutEnter = () => {
    if (activitiesTimeoutRef.current) clearTimeout(activitiesTimeoutRef.current);
    if (aboutTimeoutRef.current) clearTimeout(aboutTimeoutRef.current);
    setAboutDropdown(true);
    setActivitiesDropdown(false);
  };

  const handleAboutLeave = () => {
    if (aboutTimeoutRef.current) clearTimeout(aboutTimeoutRef.current);
    aboutTimeoutRef.current = setTimeout(() => {
      setAboutDropdown(false);
    }, 250);
  };

  // Close mega-dropdowns on click outside
  useEffect(() => {
    if (!activitiesDropdown && !aboutDropdown) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        activitiesDropdown &&
        activitiesRef.current && !activitiesRef.current.contains(e.target as Node) &&
        activitiesTriggerRef.current && !activitiesTriggerRef.current.contains(e.target as Node)
      ) {
        setActivitiesDropdown(false);
      }
      if (
        aboutDropdown &&
        aboutRef.current && !aboutRef.current.contains(e.target as Node) &&
        aboutTriggerRef.current && !aboutTriggerRef.current.contains(e.target as Node)
      ) {
        setAboutDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activitiesDropdown, aboutDropdown]);

  // "Get Involved" now also covers the merged contact page.
  const engagementActive = location.pathname === '/get-involved' || location.pathname === '/contact';
  const avatarSrc = resolveMediaUrl(user?.picture);

  return (
    <header
      onFocusCapture={() => setHidden(false)}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 py-2 sm:py-3 ${
        hidden && !mobileOpen && !aboutDropdown && !activitiesDropdown && !profileDropdown ? '-translate-y-full' : 'translate-y-0'
      } ${
        scrolled
          ? 'bg-[#FDFCF6] shadow-sm border-b border-gray-100'
          : 'bg-transparent shadow-none border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center group flex-shrink-0">
          <ResponsiveImage
            id="navbar-logo-target"
            src="/ashamei.png"
            sizes="(min-width: 1024px) 250px, (min-width: 640px) 220px, 190px"
            loading="eager"
            alt="Ashamei Foundation"
            className="h-12 sm:h-14 lg:h-16 max-w-[190px] sm:max-w-[220px] lg:max-w-[250px] w-auto object-contain group-hover:scale-105 transition-transform"
          />
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className={`hidden lg:flex items-center gap-6 xl:gap-8 font-bold text-sm transition-colors ${
          scrolled ? 'text-[#042F2E]' : 'text-white'
        }`}>
          <Link
            to="/"
            className={`transition-colors ${scrolled ? 'hover:text-orange-700' : 'hover:text-orange-400'} ${
              location.pathname === '/' ? (scrolled ? 'text-orange-700 border-b-2 border-orange-500 pb-0.5' : 'text-orange-400 border-b-2 border-orange-400 pb-0.5') : ''
            }`}
          >
            Home
          </Link>
          <div className="relative" ref={aboutTriggerRef} onMouseEnter={handleAboutEnter} onMouseLeave={handleAboutLeave} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setAboutDropdown(false); }}>
            <button
              type="button"
              onClick={event => { setAboutDropdown(open => event?.detail === 0 ? !open : true); setActivitiesDropdown(false); }}
              aria-expanded={aboutDropdown}
              aria-controls="about-menu"
              className={`flex items-center gap-1.5 whitespace-nowrap transition-colors py-2 ${
                scrolled ? 'hover:text-orange-700' : 'hover:text-orange-400'
              } ${location.pathname === '/about'
                ? (scrolled ? 'text-orange-700 border-b-2 border-orange-500 pb-0.5' : 'text-orange-400 border-b-2 border-orange-400 pb-0.5')
                : ''}`}
            >
              <span>About Us</span>
              <svg className={`w-4 h-4 transition-transform duration-200 ${aboutDropdown ? 'rotate-180 text-orange-400' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {aboutDropdown && (
              <div id="about-menu" className="fixed left-0 right-0 top-[56px] sm:top-[64px] lg:top-[72px] z-50 pointer-events-none px-4 sm:px-6 lg:px-8 pt-2" style={{ animation: 'megaDropdownIn 0.3s ease-out' }}>
                <div ref={aboutRef} onMouseEnter={handleAboutEnter} onMouseLeave={handleAboutLeave} style={{ backgroundColor: '#f5f1e8' }} className="max-w-6xl mx-auto pointer-events-auto rounded-3xl shadow-[0_25px_70px_-15px_rgba(4,47,46,0.35)] border border-orange-500/25 overflow-hidden">
                  <div className="p-6 lg:p-8">
                    <div className="grid grid-cols-12 gap-8">
                      <div className="col-span-4 relative flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-3 mb-4">
                            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#042F2E]/70">About Our Foundation</span>
                            <div className="h-px w-10 bg-orange-500" />
                          </div>
                          <p className="text-3xl font-black text-[#042F2E] leading-tight mb-4">Rooted in Care.<br />United by Purpose.</p>
                          <p className="text-sm text-[#042F2E]/70 leading-relaxed mb-6">Discover the mission, values, and people behind our commitment to stronger, more inclusive communities.</p>
                          <Link to="/about" onClick={() => setAboutDropdown(false)} className="inline-flex items-center gap-2.5 bg-orange-400 hover:bg-orange-300 text-[#042F2E] font-bold text-sm px-6 py-3 rounded-full transition-all hover:shadow-lg hover:shadow-orange-500/25 hover:-translate-y-0.5 active:translate-y-0">
                            <span>Explore Our Foundation</span>
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                          </Link>
                        </div>
                        <div className="mt-6 relative rounded-2xl overflow-hidden shadow-md border border-[#042F2E]/10 group">
                          <ResponsiveImage src="/dropdown-images/about-feature.jpg" alt="Hands joined together in collaboration" className="w-full h-32 object-cover transition-transform duration-500 group-hover:scale-105" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3">
                            <span className="text-white text-xs font-medium tracking-wide drop-shadow">People at the Heart of Our Work</span>
                          </div>
                        </div>
                      </div>
                      <div className="col-span-8 flex flex-col gap-0 divide-y divide-[#042F2E]/10">
                        {aboutItems.map(item => (
                          <Link key={item.path} to={item.path} onClick={() => setAboutDropdown(false)} className="flex items-center gap-5 py-4 px-2 group hover:bg-white/50 rounded-xl transition-all">
                            <div className="flex-shrink-0 w-24 h-16 rounded-xl overflow-hidden shadow-md">
              <ResponsiveImage src={item.image} sizes="96px" alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                            </div>
                            <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}><item.icon className="w-5 h-5" aria-hidden="true" /></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-[#042F2E] group-hover:text-orange-700 transition-colors">{item.title}</p>
                              <p className="text-xs text-[#042F2E]/60 leading-relaxed mt-0.5">{item.description}</p>
                            </div>
                            <svg className="w-5 h-5 flex-shrink-0 text-[#042F2E]/30 group-hover:text-orange-500 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Activities Mega-Menu Dropdown */}
          <div
            className="relative"
            ref={activitiesTriggerRef}
            onMouseEnter={handleActivitiesEnter}
            onMouseLeave={handleActivitiesLeave}
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setActivitiesDropdown(false); }}
          >
            <button
              type="button"
              aria-expanded={activitiesDropdown}
              aria-controls="activities-menu"
              onClick={event => { setActivitiesDropdown(open => event?.detail === 0 ? !open : true); setAboutDropdown(false); }}
              className={`flex items-center gap-1.5 transition-colors py-2 ${
                scrolled ? 'hover:text-orange-700' : 'hover:text-orange-400'
              } ${
                location.pathname.startsWith('/programs')
                  ? (scrolled ? 'text-orange-700 border-b-2 border-orange-500 pb-0.5' : 'text-orange-400 border-b-2 border-orange-400 pb-0.5')
                  : ''
              }`}
            >
              <span>Thematic Areas</span>
              <svg
                className={`w-4 h-4 transition-transform duration-200 ${activitiesDropdown ? 'rotate-180 text-orange-400' : ''
                  }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {activitiesDropdown && (
              <div
                id="activities-menu"
                className="fixed left-0 right-0 top-[56px] sm:top-[64px] lg:top-[72px] z-50 pointer-events-none px-4 sm:px-6 lg:px-8 pt-2"
                style={{ animation: 'megaDropdownIn 0.3s ease-out' }}
              >
                <div
                  ref={activitiesRef}
                  onMouseEnter={handleActivitiesEnter}
                  onMouseLeave={handleActivitiesLeave}
                  style={{ backgroundColor: '#f5f1e8' }}
                  className="max-w-6xl mx-auto pointer-events-auto rounded-3xl shadow-[0_25px_70px_-15px_rgba(4,47,46,0.35)] border border-orange-500/25 overflow-hidden"
                >
                  <div className="p-6 lg:p-8">
                    <div className="grid grid-cols-12 gap-8">
                      {/* Left Panel */}
                      <div className="col-span-4 relative flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-3 mb-4">
                            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#042F2E]/70">Our Thematic Areas</span>
                            <div className="h-px w-10 bg-orange-500" />
                          </div>
                          <p className="text-3xl font-black text-[#042F2E] leading-tight mb-4">
                            Five Pillars<br />for Stronger<br />Communities
                          </p>
                          <p className="text-sm text-[#042F2E]/70 leading-relaxed mb-6">
                            Our work focuses on creating lasting impact through five interconnected pillars, each designed to build resilient, inclusive, and sustainable communities across India.
                          </p>
                          <Link
                            to="/programs"
                            className="inline-flex items-center gap-2.5 bg-orange-400 hover:bg-orange-300 text-[#042F2E] font-bold text-sm px-6 py-3 rounded-full transition-all hover:shadow-lg hover:shadow-orange-500/25 hover:-translate-y-0.5 active:translate-y-0"
                            onClick={() => setActivitiesDropdown(false)}
                          >
                            <span>Explore All Thematic Areas</span>
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                            </svg>
                          </Link>
                        </div>
                        {/* Featured visual & tagline */}
                        <div className="mt-6 relative">
                          <div className="relative rounded-2xl overflow-hidden shadow-md border border-[#042F2E]/10 group">
                            <ResponsiveImage
                              src="/dropdown-images/activities-feature.jpg"
                              alt="Community Impact & Growth"
                              className="w-full h-32 object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3">
                              <span className="text-white text-xs font-medium tracking-wide drop-shadow">
                                Grounded in Community Impact
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-3">
                            <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                            </svg>
                            <span className="text-xs font-semibold text-[#042F2E]/60 tracking-wide">
                              People <span className="mx-1 text-[#042F2E]/30">|</span> Planet <span className="mx-1 text-[#042F2E]/30">|</span> Prosperity
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Panel – Activity rows */}
                      <div className="col-span-8 flex flex-col gap-0 divide-y divide-[#042F2E]/10">
                        {programs.map((prog, idx) => {
                          const thumbnails = [
                            '/dropdown-images/community.jpg',
                            '/dropdown-images/environment.jpg',
                            '/dropdown-images/education.jpg',
                            '/dropdown-images/health.jpg',
                            '/dropdown-images/disaster.jpg',
                          ];
                          const iconColors = ['bg-orange-100 text-orange-500', 'bg-teal-100 text-teal-600', 'bg-blue-100 text-blue-600', 'bg-rose-100 text-rose-500', 'bg-amber-100 text-amber-600'];
                          const icons = [
                            /* Community */ <svg key="c" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
                            /* Environment */ <svg key="e" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
                            /* Education */ <svg key="ed" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>,
                            /* Health */ <svg key="h" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>,
                            /* Disaster */ <svg key="d" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" /></svg>,
                          ];
                          return (
                            <Link
                              key={prog.id}
                              to={`/programs/${prog.slug}`}
                              className="flex items-center gap-5 py-4 px-2 group hover:bg-white/50 rounded-xl transition-all"
                              onClick={() => setActivitiesDropdown(false)}
                            >
                              {/* Thumbnail */}
                              <div className="flex-shrink-0 w-24 h-16 rounded-xl overflow-hidden shadow-md">
                                <ResponsiveImage
                                  src={thumbnails[idx] || thumbnails[0]}
                                  alt={prog.title}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                />
                              </div>
                              {/* Icon */}
                              <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${iconColors[idx]}`}>
                                {icons[idx]}
                              </div>
                              {/* Text */}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-[#042F2E] group-hover:text-orange-700 transition-colors">
                                  {prog.title}
                                </p>
                                <p className="text-xs text-[#042F2E]/60 line-clamp-1 mt-0.5">
                                  {prog.shortDescription}
                                </p>
                              </div>
                              {/* Arrow */}
                              <svg className="w-5 h-5 flex-shrink-0 text-[#042F2E]/30 group-hover:text-orange-500 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/blogs"
            className={`transition-colors ${scrolled ? 'hover:text-orange-700' : 'hover:text-orange-400'} ${
              location.pathname.startsWith('/blogs')
                ? (scrolled ? 'text-orange-700 border-b-2 border-orange-500 pb-0.5' : 'text-orange-400 border-b-2 border-orange-400 pb-0.5')
                : ''
            }`}
          >
            Stories
          </Link>

        </nav>

        {/* Get Involved and account actions */}
        <div className="hidden lg:flex items-center gap-2.5 flex-shrink-0">
          <Link to="/get-involved" className={involvementButtonClass} aria-current={engagementActive ? 'page' : undefined}>
            <InvolvementButtonLabel />
          </Link>
          {user ? (
            <div className="relative" ref={profileRef} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setProfileDropdown(false); }}>
              {/* Avatar only — the name lives inside the menu, not the bar */}
              <button
                onClick={() => setProfileDropdown((open) => !open)}
                aria-label="Account menu"
                aria-controls="account-navigation"
                aria-expanded={profileDropdown}
                className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-teal-50 border-2 shadow-sm transition-colors ${
                  profileDropdown ? 'border-orange-500' : 'border-teal-200 hover:border-orange-500'
                }`}
              >
                {avatarSrc ? (
                  <ResponsiveImage src={avatarSrc} alt="" className="w-full h-full object-cover" />
                ) : user.fullname ? (
                  <span className="text-sm font-black text-orange-500">
                    {user.fullname[0].toUpperCase()}
                  </span>
                ) : (
                  <User className="w-4 h-4 text-orange-500" />
                )}
              </button>

              {profileDropdown && (
                <div className="absolute top-full right-0 w-60 pt-3 animate-fade-in z-50">
                  <div
                    id="account-navigation"
                    className="bg-[#042F2E]/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-teal-700/60 p-2 flex flex-col gap-1"
                  >
                    <div className="px-3 py-2.5 border-b border-teal-800/60 mb-1 min-w-0">
                      <div className="text-sm font-bold text-white truncate">{user.fullname}</div>
                      <div className="text-xs text-teal-200/80 truncate mt-0.5">{user.email}</div>
                    </div>

                    {user.role === 'admin' && (
                      <Link
                        to="/admin"

                        className="px-3 py-2.5 text-sm text-white hover:bg-teal-900/80 hover:text-orange-400 rounded-xl transition-colors flex items-center gap-2.5"
                        onClick={() => setProfileDropdown(false)}
                      >
                        <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
                        Dashboard
                      </Link>
                    )}
                    <Link
                      to="/myblogs"

                      className="px-3 py-2.5 text-sm text-white hover:bg-teal-900/80 hover:text-orange-400 rounded-xl transition-colors flex items-center gap-2.5"
                      onClick={() => setProfileDropdown(false)}
                    >
                      <FileText className="w-4 h-4 flex-shrink-0" />
                      My Blogs
                    </Link>
                    {/* <Link
                      to="/my-donations"

                      className="px-3 py-2.5 text-sm text-white hover:bg-teal-900/80 hover:text-orange-400 rounded-xl transition-colors flex items-center gap-2.5"
                      onClick={() => setProfileDropdown(false)}
                    >
                      <Heart className="w-4 h-4 flex-shrink-0" />
                      My Donations
                    </Link> */}
                    <Link
                      to="/profile"

                      className="px-3 py-2.5 text-sm text-white hover:bg-teal-900/80 hover:text-orange-400 rounded-xl transition-colors flex items-center gap-2.5"
                      onClick={() => setProfileDropdown(false)}
                    >
                      <Settings className="w-4 h-4 flex-shrink-0" />
                      Profile Settings
                    </Link>

                    <div className="h-px bg-teal-800/60 my-1" />
                    <button

                      onClick={() => { setProfileDropdown(false); logout(); }}
                      className="px-3 py-2.5 text-sm text-red-400 hover:bg-teal-900/80 rounded-xl transition-colors flex items-center gap-2.5 w-full text-left"
                    >
                      <LogOut className="w-4 h-4 flex-shrink-0" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className={headerButtonClass}
            >
              Sign In
            </Link>
          )}
          {/* <Link
            to="/donate"
            className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all text-sm tracking-wide flex items-center gap-2 whitespace-nowrap flex-shrink-0"
          >
            <span>Donate</span>
            <svg className="w-4 h-4 text-white flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </Link> */}
        </div>

        {/* Mobile menu button */}
        <button
          ref={mobileTriggerRef}
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className={`lg:hidden min-h-11 min-w-11 p-2 transition-colors ${scrolled ? 'text-[#042F2E]' : 'text-white'}`}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
        >
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="lg:hidden bg-[#042F2E] border-t border-teal-800/60 px-4 pt-4 pb-6 mt-3 space-y-3 shadow-2xl animate-fade-in max-h-[calc(100dvh-6rem)] overflow-y-auto">
          <Link
            to="/"
            className="block text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
            onClick={() => setMobileOpen(false)}
          >
            Home
          </Link>
          <details className="px-3 py-2 text-white">
            <summary className="cursor-pointer font-medium">About Us</summary>
            <div className="mt-2 pl-3 border-l-2 border-teal-800">
              <Link to="/about" onClick={() => setMobileOpen(false)} className="block py-2 text-sm">About Us</Link>
              {aboutItems.map((item) => <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)} className="block py-2 text-sm hover:text-orange-400">{item.title}</Link>)}
            </div>
          </details>
          <div className="py-1 px-3">
            <span className="text-xs uppercase font-bold tracking-wider text-orange-400">Thematic Areas</span>
            <div className="mt-2 space-y-1 pl-2 border-l-2 border-teal-800">
              {programs.map((prog) => (
                <Link
                  key={prog.id}
                  to={`/programs/${prog.slug}`}
                  className="flex items-center gap-2.5 text-gray-200 text-sm py-2 hover:text-orange-400"
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="w-6 h-6 rounded bg-teal-900 text-orange-400 font-bold text-xs flex items-center justify-center flex-shrink-0">
                    {prog.icon}
                  </span>
                  <span className="font-medium">{prog.title}</span>
                </Link>
              ))}
            </div>
          </div>
          <Link
            to="/blogs"
            className="block text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
            onClick={() => setMobileOpen(false)}
          >
            Stories
          </Link>


          {/* Account */}
          <div className="pt-3 border-t border-teal-800/60">
            {user ? (
              <>
                <div className="flex items-center gap-3 px-3 py-2 mb-1 min-w-0">
                  <span className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center bg-teal-800 border-2 border-teal-700 flex-shrink-0">
                    {avatarSrc ? (
                      <ResponsiveImage src={avatarSrc} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-sm font-black text-orange-400">
                        {(user.fullname || 'A')[0].toUpperCase()}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-white truncate">{user.fullname}</span>
                    <span className="block text-xs text-teal-200/80 truncate">{user.email}</span>
                  </span>
                </div>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-2.5 text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
                    onClick={() => setMobileOpen(false)}
                  >
                    <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
                    Dashboard
                  </Link>
                )}
                <Link
                  to="/myblogs"
                  className="flex items-center gap-2.5 text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
                  onClick={() => setMobileOpen(false)}
                >
                  <FileText className="w-4 h-4 flex-shrink-0" />
                  My Blogs
                </Link>
                {/* <Link
                  to="/my-donations"
                  className="flex items-center gap-2.5 text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
                  onClick={() => setMobileOpen(false)}
                >
                  <Heart className="w-4 h-4 flex-shrink-0" />
                  My Donations
                </Link> */}
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
                  onClick={() => setMobileOpen(false)}
                >
                  <Settings className="w-4 h-4 flex-shrink-0" />
                  Profile Settings
                </Link>
                <button
                  onClick={() => { setMobileOpen(false); logout(); }}
                  className="flex items-center gap-2.5 text-red-400 font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50 w-full text-left"
                >
                  <LogOut className="w-4 h-4 flex-shrink-0" />
                  Sign Out
                </button>
              </>
            ) : null}
            <div className="flex items-center gap-2.5 pt-2">
              {!user && (
                <Link to="/login" className={`${headerButtonClass} flex-1`} onClick={() => setMobileOpen(false)}>
                  Sign In
                </Link>
              )}
              <Link to="/get-involved" className={`${involvementButtonClass} flex-1`} aria-current={engagementActive ? 'page' : undefined} onClick={() => setMobileOpen(false)}>
                <InvolvementButtonLabel />
              </Link>
            </div>
          </div>

          {/* <div className="pt-3 border-t border-teal-800/60">
            <Link
              to="/donate"
              className="flex items-center justify-center gap-2 w-full text-center bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-orange-500/30"
              onClick={() => setMobileOpen(false)}
            >
              <span>Donate Now</span>
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </Link>
          </div> */}
        </nav>
      )}
    </header>
  );
};

export default Navbar;
