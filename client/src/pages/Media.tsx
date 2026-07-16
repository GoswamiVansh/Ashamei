import { useState } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import InitiativeReels from '../components/InitiativeReels';

const pressReleases = [
  {
    date: 'June 2025',
    title: 'Ashamei Foundation Expands Rural Health Coverage to 12 New Districts in UP & MP',
    outlet: 'Press Trust of India',
    category: 'Healthcare',
    summary: 'The Foundation inaugurated 12 new mobile diagnostic vans equipped with point-of-care testing facilities, bringing preventive healthcare to over 80,000 residents in underserved blocks.',
  },
  {
    date: 'April 2025',
    title: 'Ashamei Disburses ₹8 Crore in CSR-Funded Micro-Grants to 1,200 Women SHGs',
    outlet: 'The Hindu Business Line',
    category: 'Livelihoods',
    summary: 'Corporate partners under Section 135 CSR collaboration have jointly funded a revolving micro-grant corpus, enabling women-led self-help groups across Rajasthan, Bihar, and Odisha.',
  },
  {
    date: 'February 2025',
    title: 'Foundation Launches India\'s First Community-Led Digital Learning Hub Network',
    outlet: 'Indian Express',
    category: 'Education',
    summary: 'A network of 50 digitally equipped community learning centers has been operationalized in tribal districts of Jharkhand and Chhattisgarh, serving 15,000+ first-generation learners.',
  },
  {
    date: 'November 2024',
    title: 'Ashamei Foundation Receives NITI Aayog Certification for Impact Measurement Framework',
    outlet: 'Economic Times',
    category: 'Recognition',
    summary: 'The independent third-party social audit report was certified by NITI Aayog Darpan, validating the Foundation\'s baseline survey methodology and utilization certificate processes.',
  },
  {
    date: 'August 2024',
    title: 'Partnership with 100+ Corporates for CSR Project Execution Crosses ₹30 Cr Milestone',
    outlet: 'Business Standard',
    category: 'CSR',
    summary: 'Cumulative Section 135 CSR funding channeled through Ashamei has surpassed ₹30 crore, making it one of India\'s fastest-growing NGO-corporate CSR implementation partners.',
  },
  {
    date: 'May 2024',
    title: 'Ashamei\'s Annual Field Report 2023-24 Highlights 500,000+ Direct Beneficiaries',
    outlet: 'NGO India',
    category: 'Impact',
    summary: 'The annual verified impact report documents reach across healthcare, education, livelihoods, and financial access pillars across 50+ districts in 10 Indian states.',
  },
];

const photoGallery = [
  { id: 1, url: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=640&q=80', caption: 'Mobile Health Camp — Uttar Pradesh', tag: 'Healthcare' },
  { id: 2, url: 'https://images.unsplash.com/photo-1610500796385-3ffc1ae2f046?w=640&q=80', caption: 'Community Learning Hub — Jharkhand', tag: 'Education' },
  { id: 3, url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=640&q=80', caption: 'Women SHG Workshop — Bihar', tag: 'Livelihoods' },
  { id: 4, url: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=640&q=80', caption: 'Field Monitoring — CSR Site Visit', tag: 'CSR' },
  { id: 5, url: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=640&q=80', caption: 'Remedial Education Session — Rajasthan', tag: 'Education' },
  { id: 6, url: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?w=640&q=80', caption: 'Diagnostic Van Deployment — MP', tag: 'Healthcare' },
];

const categoryColors: Record<string, string> = {
  Healthcare: 'bg-red-50 text-red-700 border-red-200',
  Livelihoods: 'bg-green-50 text-green-700 border-green-200',
  Education: 'bg-blue-50 text-blue-700 border-blue-200',
  Recognition: 'bg-purple-50 text-purple-700 border-purple-200',
  CSR: 'bg-orange-50 text-orange-700 border-orange-200',
  Impact: 'bg-teal-50 text-teal-700 border-teal-200',
};

const Media = () => {
  const [filter, setFilter] = useState('All');
  const categories = ['All', 'Healthcare', 'Education', 'Livelihoods', 'CSR', 'Recognition', 'Impact'];

  const filtered = filter === 'All' ? pressReleases : pressReleases.filter((p) => p.category === filter);

  return (
    <main className="bg-white overflow-hidden">
      {/* Hero */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Press & Media
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            News & <span className="text-orange-400">Field Coverage</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Press releases, media coverage, photo documentation, and field stories from our on-ground operations across India.
          </p>
        </div>
      </section>

      {/* Press Releases */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Press Releases</span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Latest Media Coverage</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    filter === cat
                      ? 'bg-[#042F2E] text-white border-[#042F2E]'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-orange-400 hover:text-orange-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((item, idx) => (
            <ScrollReveal key={idx} delay={idx % 2 + 1}>
              <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:border-orange-200 transition-all group h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${categoryColors[item.category] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                      {item.category}
                    </span>
                    <span className="text-xs text-gray-400 font-medium">{item.date}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-[#042F2E] leading-snug group-hover:text-orange-600 transition-colors mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{item.summary}</p>
                </div>
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                  <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded border border-teal-100">{item.outlet}</span>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Photo Gallery */}
      <section className="py-20 bg-gray-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Field Documentation</span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Photo Gallery</h2>
              <div className="w-16 h-1 bg-orange-500 rounded-full mx-auto mt-4" />
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {photoGallery.map((photo, idx) => (
              <ScrollReveal key={photo.id} delay={idx % 3 + 1}>
                <div className="relative overflow-hidden rounded-2xl group shadow-md">
                  <img
                    src={photo.url}
                    alt={photo.caption}
                    className="w-full h-56 object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#042F2E]/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-2 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300">
                    <span className="text-xs font-bold text-orange-300 uppercase tracking-wider">{photo.tag}</span>
                    <p className="text-white text-sm font-semibold mt-0.5">{photo.caption}</p>
                  </div>
                  <div className="absolute top-3 left-3">
                    <span className="text-xs font-bold bg-orange-500 text-white px-2.5 py-1 rounded-full">{photo.tag}</span>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Initiatives Reels & YouTube Shorts Showcase */}
      <InitiativeReels />

      {/* Media Inquiry CTA */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="bg-[#042F2E] rounded-3xl p-10 sm:p-14 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
            <div className="relative z-10 space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-400 bg-orange-500/15 border border-orange-500/30 px-4 py-1.5 rounded-full inline-block">Media Inquiries</span>
              <h2 className="text-3xl sm:text-4xl font-black text-white">Journalists & Documentary Makers</h2>
              <p className="text-teal-100/80 text-lg max-w-2xl mx-auto leading-relaxed">
                We welcome field visits, interviews, and documentary access to our on-ground programs. Contact our communications team for credentials and permissions.
              </p>
              <a
                href="mailto:media@ashamei.org"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg shadow-orange-500/25 transition-all hover:-translate-y-0.5 mt-2"
              >
                <span>Contact Media Team</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </a>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </main>
  );
};

export default Media;
