import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { programs } from '../utils/data';
import { useUser } from '../context/userContext';
import { User, LogOut } from 'lucide-react';

const resourceItems = [
  { path: '/media', title: 'Media & News', desc: 'Press releases, photo documentation & coverage', code: 'PR' },
  { path: '/awards', title: 'Awards & Certifications', desc: 'National recognitions, 80G, 12A, CSR-1', code: 'AW' },
  { path: '/financials', title: 'Financial Disclosures', desc: 'Audited accounts & budget allocation', code: 'FN' },
  { path: '/annual-reports', title: 'Annual Reports', desc: 'Full-year impact reports & quarterly updates', code: 'AR' },
  { path: '/policies', title: 'Policies & Governance', desc: 'Safeguarding, MoA, CSR framework, FCRA', code: 'PL' },
];

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activitiesDropdown, setActivitiesDropdown] = useState(false);
  const [resourcesDropdown, setResourcesDropdown] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useUser();
  const [profileDropdown, setProfileDropdown] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setActivitiesDropdown(false);
    setResourcesDropdown(false);
  }, [location]);

  return (
    <header
      className={`absolute top-0 left-0 right-0 z-50 transition-all duration-300 ${location.pathname !== '/'
        ? 'bg-[#042F2E]/95 backdrop-blur-md shadow-lg border-b border-teal-800/40 py-3'
        : 'bg-gradient-to-b from-black/60 via-black/30 to-transparent py-5'
        }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center group flex-shrink-0">
          <img
            id="navbar-logo-target"
            src="/ashamei.png"
            alt="Ashamei Foundation"
            className="h-16 sm:h-20 max-w-[260px] sm:max-w-[320px] w-auto object-contain group-hover:scale-105 transition-transform"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 text-white font-medium text-sm lg:text-base">
          <Link
            to="/"
            className={`hover:text-orange-400 transition-colors ${location.pathname === '/' ? 'text-orange-400 font-semibold' : ''
              }`}
          >
            Home
          </Link>
          <Link
            to="/about"
            className={`hover:text-orange-400 transition-colors ${location.pathname === '/about' ? 'text-orange-400 font-semibold' : ''
              }`}
          >
            About
          </Link>

          {/* Activities Mega-Menu Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setActivitiesDropdown(true)}
            onMouseLeave={() => setActivitiesDropdown(false)}
          >
            <button
              onClick={() => setActivitiesDropdown(!activitiesDropdown)}
              className={`flex items-center gap-1.5 hover:text-orange-400 transition-colors py-2 ${location.pathname === '/programs' ? 'text-orange-400 font-semibold' : ''
                }`}
            >
              <span>Activities</span>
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
              <div className="absolute top-full left-0 w-80 sm:w-96 pt-2 animate-fade-in z-50">
                <div className="bg-[#042F2E]/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-teal-700/60 p-3 flex flex-col gap-1.5">
                  <div className="px-3 py-1.5 border-b border-teal-800/60 mb-1 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-teal-300">
                    <span>Our 5 Statutory Pillars</span>
                    <span className="text-orange-400">On-Ground Action</span>
                  </div>
                  {programs.map((prog) => (
                    <Link
                      key={prog.id}
                      to={`/programs/${prog.slug}`}
                      className="flex items-start gap-3.5 p-3 rounded-xl hover:bg-teal-900/80 hover:translate-x-1 transition-all group border border-transparent hover:border-teal-700/60"
                      onClick={() => setActivitiesDropdown(false)}
                    >
                      <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-teal-900/90 text-orange-400 font-black text-xs flex items-center justify-center border border-teal-700/60 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                        {prog.icon}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold text-white group-hover:text-orange-400 transition-colors leading-snug">
                          {prog.title}
                        </span>
                        <span className="text-xs text-teal-200/80 line-clamp-1 mt-0.5">
                          {prog.shortDescription}
                        </span>
                      </div>
                    </Link>
                  ))}
                  <div className="border-t border-teal-800/60 mt-1 pt-2">
                    <Link
                      to="/programs"
                      className="flex items-center justify-center gap-2 bg-teal-900/50 hover:bg-teal-800/80 text-orange-400 hover:text-orange-300 font-bold text-xs uppercase tracking-wider py-2.5 rounded-xl transition-all border border-teal-700/40"
                      onClick={() => setActivitiesDropdown(false)}
                    >
                      <span>Explore All 5 Pillars</span>
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Resources Mega-Menu Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setResourcesDropdown(true)}
            onMouseLeave={() => setResourcesDropdown(false)}
          >
            <button
              onClick={() => setResourcesDropdown(!resourcesDropdown)}
              className={`flex items-center gap-1.5 hover:text-orange-400 transition-colors py-2 ${['/media', '/awards', '/financials', '/annual-reports', '/policies'].includes(location.pathname)
                ? 'text-orange-400 font-semibold'
                : ''
                }`}
            >
              <span>Resources</span>
              <svg
                className={`w-4 h-4 transition-transform duration-200 ${resourcesDropdown ? 'rotate-180 text-orange-400' : ''
                  }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {resourcesDropdown && (
              <div className="absolute top-full left-0 w-80 sm:w-96 pt-2 animate-fade-in z-50">
                <div className="bg-[#042F2E]/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-teal-700/60 p-3 flex flex-col gap-1.5">
                  <div className="px-3 py-1.5 border-b border-teal-800/60 mb-1 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-teal-300">
                    <span>Institutional Repository</span>
                    <span className="text-orange-400">Verified Data</span>
                  </div>
                  {resourceItems.map((res) => (
                    <Link
                      key={res.path}
                      to={res.path}
                      className="flex items-start gap-3.5 p-3 rounded-xl hover:bg-teal-900/80 hover:translate-x-1 transition-all group border border-transparent hover:border-teal-700/60"
                      onClick={() => setResourcesDropdown(false)}
                    >
                      <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-teal-900/90 text-orange-400 font-black text-xs flex items-center justify-center border border-teal-700/60 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                        {res.code}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold text-white group-hover:text-orange-400 transition-colors leading-snug">
                          {res.title}
                        </span>
                        <span className="text-xs text-teal-200/80 line-clamp-1 mt-0.5">
                          {res.desc}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            to="/blogs"
            className={`hover:text-orange-400 transition-colors ${location.pathname === '/blogs' ? 'text-orange-400 font-semibold' : ''
              }`}
          >
            Blog
          </Link>
          <Link
            to="/get-involved"
            className={`hover:text-orange-400 transition-colors ${location.pathname === '/get-involved' ? 'text-orange-400 font-semibold' : ''
              }`}
          >
            Get Involved
          </Link>
          <Link
            to="/contact"
            className={`hover:text-orange-400 transition-colors ${location.pathname === '/contact' ? 'text-orange-400 font-semibold' : ''
              }`}
          >
            Contact
          </Link>
        </nav>

        {/* Actions (Login / Donate) */}
        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <div 
              className="relative"
              onMouseEnter={() => setProfileDropdown(true)}
              onMouseLeave={() => setProfileDropdown(false)}
            >
              <button className="flex items-center gap-2 text-white hover:text-orange-400 transition-colors py-2 font-medium">
                <div className="w-8 h-8 rounded-full bg-teal-800 flex items-center justify-center border border-teal-700 shadow-sm text-sm overflow-hidden">
                  {user.picture ? (
                    <img src={user.picture} alt={user.fullname} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-4 h-4 text-orange-400" />
                  )}
                </div>
                <span className="max-w-[100px] truncate">{user.fullname}</span>
              </button>
              
              {profileDropdown && (
                <div className="absolute top-full right-0 w-48 pt-2 animate-fade-in z-50">
                  <div className="bg-[#042F2E]/95 backdrop-blur-xl rounded-xl shadow-2xl border border-teal-700/60 p-2 flex flex-col gap-1">
                    {user.role === 'admin' && (
                      <Link 
                        to="/admin" 
                        className="px-4 py-2 text-sm text-white hover:bg-teal-900/80 hover:text-orange-400 rounded-lg transition-colors flex items-center gap-2"
                        onClick={() => setProfileDropdown(false)}
                      >
                        Dashboard
                      </Link>
                    )}
                    <Link 
                      to="/myblogs" 
                      className="px-4 py-2 text-sm text-white hover:bg-teal-900/80 hover:text-orange-400 rounded-lg transition-colors flex items-center gap-2"
                      onClick={() => setProfileDropdown(false)}
                    >
                      My Blogs
                    </Link>
                    <div className="h-px bg-teal-800/60 my-1"></div>
                    <button 
                      onClick={() => { setProfileDropdown(false); logout(); }}
                      className="px-4 py-2 text-sm text-red-400 hover:bg-teal-900/80 rounded-lg transition-colors flex items-center gap-2 w-full text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="text-white hover:text-orange-400 font-medium text-sm transition-colors mr-2"
            >
              Sign In
            </Link>
          )}

          <Link
            to="/donate"
            className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all text-sm tracking-wide flex items-center gap-2"
          >
            <span>Donate</span>
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden text-white p-2 focus:outline-none"
          aria-label="Toggle Menu"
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
        <div className="md:hidden bg-[#042F2E] border-t border-teal-800/60 px-4 pt-4 pb-6 mt-3 space-y-3 shadow-2xl animate-fade-in">
          <Link
            to="/"
            className="block text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
            onClick={() => setMobileOpen(false)}
          >
            Home
          </Link>
          <Link
            to="/about"
            className="block text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
            onClick={() => setMobileOpen(false)}
          >
            About
          </Link>
          <div className="py-1 px-3">
            <span className="text-xs uppercase font-bold tracking-wider text-orange-400">Activities</span>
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
          <div className="py-1 px-3">
            <span className="text-xs uppercase font-bold tracking-wider text-orange-400">Resources</span>
            <div className="mt-2 space-y-1 pl-2 border-l-2 border-teal-800">
              {resourceItems.map((res) => (
                <Link
                  key={res.path}
                  to={res.path}
                  className="flex items-center gap-2.5 text-gray-200 text-sm py-2 hover:text-orange-400"
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="w-6 h-6 rounded bg-teal-900 text-orange-400 font-bold text-xs flex items-center justify-center flex-shrink-0">
                    {res.code}
                  </span>
                  <span className="font-medium">{res.title}</span>
                </Link>
              ))}
            </div>
          </div>
          <Link
            to="/blogs"
            className="block text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
            onClick={() => setMobileOpen(false)}
          >
            Blog
          </Link>
          <Link
            to="/get-involved"
            className="block text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
            onClick={() => setMobileOpen(false)}
          >
            Get Involved
          </Link>
          <Link
            to="/contact"
            className="block text-white font-medium py-2 px-3 rounded-lg hover:bg-teal-900/50"
            onClick={() => setMobileOpen(false)}
          >
            Contact Us
          </Link>
          <div className="pt-3 border-t border-teal-800/60">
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
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
