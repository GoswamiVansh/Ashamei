import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

const SUGGESTIONS = [
  { to: '/programs', label: 'Our Programs' },
  { to: '/blogs', label: 'Blog & Stories' },
  { to: '/get-involved', label: 'Get Involved' },
  { to: '/donate', label: 'Contribute' },
];

const NotFound = () => (
  <main className="min-h-[70vh] bg-slate-50 flex items-center justify-center px-6 py-24">
    <div className="max-w-xl w-full text-center">
      <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-extrabold uppercase tracking-widest mb-5">
        <Compass className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Error 404</span>
      </div>

      <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[#042F2E] mb-4">
        This page doesn't exist
      </h1>

      <p className="text-slate-500 font-medium mb-10 max-w-md mx-auto">
        The link may be out of date, or the address might have a typo. Here's where most people are headed.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
        {SUGGESTIONS.map(({ to, label }) => (
          <Link
            key={to}
            to={to}
            className="inline-flex min-h-11 items-center px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-700 hover:border-orange-400 hover:text-orange-700 transition-colors shadow-sm"
          >
            {label}
          </Link>
        ))}
      </div>

      <Link
        to="/"
        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#042F2E] hover:bg-teal-900 text-white text-sm font-bold shadow-md transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to home
      </Link>
    </div>
  </main>
);

export default NotFound;
