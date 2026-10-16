import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';

export const recoveryInputClass = 'block w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-base sm:text-sm font-medium shadow-sm outline-none transition-colors focus:border-[#042F2E] focus:ring-2 focus:ring-[#042F2E] disabled:opacity-60';
export const recoveryButtonClass = 'flex w-full items-center justify-center gap-2 rounded-xl bg-[#042F2E] px-4 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-[#042F2E] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

export default function PasswordRecoveryLayout({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center overflow-hidden bg-[#042F2E] font-sans">
      <meta name="referrer" content="no-referrer" />
      <ResponsiveImage src="/loginBG.png" mobileSrc="/loginBG-mobile.png" mobileMedia="(max-width: 639px) and (max-aspect-ratio: 768/941)" mobileSizes="82vh" alt="" loading="eager" fetchPriority="high" sizes="(max-width: 1023px) 1672px, (max-aspect-ratio: 1672/941) 178vh, 100vw" className="absolute inset-0 h-full w-full object-cover object-center" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-black/10" />
      <Link to="/" className="absolute left-6 top-8 z-20 sm:left-12 lg:left-20" aria-label="Ashamei Foundation home">
        <ResponsiveImage src="/ashamei.png" alt="Ashamei Foundation" loading="eager" sizes="(min-width: 640px) 210px, 150px" className="h-10 w-auto object-contain sm:h-14" />
      </Link>
      <div className="relative z-10 mx-auto flex w-full max-w-[1400px] flex-col items-center justify-between gap-10 px-6 pb-12 pt-28 sm:px-12 lg:flex-row lg:gap-24 lg:px-20 lg:py-32">
        <div className="w-full flex-1">
          <p className="mb-6 text-4xl font-black leading-tight tracking-tight text-white drop-shadow-md sm:text-5xl lg:text-6xl">
            Building stronger<br />communities.<br />Creating a <span className="text-[#e27330]">better tomorrow.</span>
          </p>
          <div className="mb-6 h-0.5 w-12 bg-[#e27330]" />
          <p className="max-w-lg text-lg font-medium leading-relaxed text-white/90 drop-shadow-md sm:text-xl">
            Ashamei Foundation works at the grassroots to empower lives and bring positive change through health, education, livelihood and sustainability.
          </p>
        </div>
        <section className="w-full max-w-md shrink-0 rounded-[2rem] border border-slate-100/50 bg-white p-6 shadow-2xl sm:p-10 lg:max-w-[440px]" aria-labelledby="recovery-title">
          <div className="mb-8 text-center">
            <h1 id="recovery-title" className="text-2xl font-bold text-[#042F2E]">{title}</h1>
            <p className="mt-2 text-sm font-medium leading-relaxed text-slate-500">{description}</p>
          </div>
          {children}
          <Link to="/login" className="mt-6 flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-[#042F2E] transition-colors hover:text-orange-700">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to sign in
          </Link>
        </section>
      </div>
    </main>
  );
}
