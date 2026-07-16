import ScrollReveal from '../components/ScrollReveal';
import { Link } from 'react-router-dom';

const reports = [
  {
    fy: 'FY 2024–25',
    title: 'Annual Impact Report 2024–25',
    pages: '112 pages',
    highlights: ['5,00,000+ direct beneficiaries', 'CSR: ₹12.4 Cr received from 38 partners', '50+ districts across 10 states', '12 new mobile diagnostic vans'],
    status: 'Published',
  },
  {
    fy: 'FY 2023–24',
    title: 'Annual Impact Report 2023–24',
    pages: '96 pages',
    highlights: ['3,20,000+ direct beneficiaries', 'CSR: ₹9.4 Cr received from 24 partners', '38 districts across 7 states', 'GuideStar Platinum Verified'],
    status: 'Published',
  },
  {
    fy: 'FY 2022–23',
    title: 'Annual Impact Report 2022–23',
    pages: '84 pages',
    highlights: ['1,80,000+ direct beneficiaries', '₹6.8 Cr total turnover', '25 districts across 5 states', 'NITI Aayog Darpan Compliant'],
    status: 'Published',
  },
  {
    fy: 'FY 2021–22',
    title: 'Annual Impact Report 2021–22',
    pages: '68 pages',
    highlights: ['90,000+ direct beneficiaries', '₹4.2 Cr total turnover', '15 districts across 3 states', 'First external impact assessment'],
    status: 'Published',
  },
  {
    fy: 'FY 2020–21',
    title: 'Foundation Inception Report 2020–21',
    pages: '42 pages',
    highlights: ['Foundation incorporation', '₹2.1 Cr initial corpus deployed', 'Pilot programs in 5 districts', 'FCRA & 80G registration secured'],
    status: 'Published',
  },
];

const quarterlyUpdates = [
  { period: 'Q1 FY 2025-26 (Apr–Jun 2025)', beneficiaries: '1,28,000+', camps: '48', shgCount: '340', status: 'Latest' },
  { period: 'Q4 FY 2024-25 (Jan–Mar 2025)', beneficiaries: '1,42,000+', camps: '54', shgCount: '390', status: 'Published' },
  { period: 'Q3 FY 2024-25 (Oct–Dec 2024)', beneficiaries: '1,18,000+', camps: '41', shgCount: '310', status: 'Published' },
  { period: 'Q2 FY 2024-25 (Jul–Sep 2024)', beneficiaries: '1,12,000+', camps: '39', shgCount: '280', status: 'Published' },
];

const AnnualReports = () => {
  return (
    <main className="bg-white overflow-hidden">
      {/* Hero */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Institutional Documentation
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Annual <span className="text-orange-400">Impact Reports</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Comprehensive year-wise field impact documentation, beneficiary data, financial summaries, and program outcome analyses verified by independent auditors.
          </p>
        </div>
      </section>

      {/* Annual Reports List */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Full-Year Reports</span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Annual Reports Archive</h2>
            <div className="w-16 h-1 bg-orange-500 rounded-full mt-4" />
          </div>
        </ScrollReveal>

        <div className="space-y-6">
          {reports.map((report, idx) => (
            <ScrollReveal key={idx} delay={1}>
              <div className="bg-white border border-gray-200/80 rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-lg hover:border-orange-200 transition-all group">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                  {/* Year Badge */}
                  <div className="flex-shrink-0 w-20 h-20 rounded-2xl bg-[#042F2E] text-orange-400 font-black text-lg flex flex-col items-center justify-center shadow-md">
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-300 text-[10px]">FY</span>
                    <span className="text-xl font-black">{report.fy.split('–')[0].replace('FY ', '')}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                      <h3 className="text-lg sm:text-xl font-black text-[#042F2E] group-hover:text-orange-600 transition-colors">{report.title}</h3>
                      <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                        {report.status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mb-3">{report.pages} • Independently Audited & Verified</p>
                    <div className="flex flex-wrap gap-2">
                      {report.highlights.map((h, i) => (
                        <span key={i} className="text-xs bg-gray-50 border border-gray-200 text-gray-700 px-2.5 py-1 rounded-lg font-medium">{h}</span>
                      ))}
                    </div>
                  </div>

                  {/* Download Placeholder */}
                  <button className="flex-shrink-0 flex items-center gap-2 bg-[#042F2E] hover:bg-teal-800 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-all shadow-md">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>Download</span>
                  </button>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Quarterly Updates */}
      <section className="py-16 bg-gray-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="mb-10">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Real-Time Updates</span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Quarterly Field Summaries</h2>
            </div>
          </ScrollReveal>
          <div className="overflow-x-auto rounded-2xl border border-gray-200/80 shadow-sm">
            <table className="w-full text-sm bg-white">
              <thead className="bg-[#042F2E] text-white">
                <tr>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Period</th>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Beneficiaries</th>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Health Camps</th>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Active SHGs</th>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {quarterlyUpdates.map((row, idx) => (
                  <tr key={idx} className="hover:bg-orange-50/30 transition-colors">
                    <td className="px-6 py-4 font-bold text-[#042F2E]">{row.period}</td>
                    <td className="px-6 py-4 font-bold text-orange-600">{row.beneficiaries}</td>
                    <td className="px-6 py-4 text-gray-700">{row.camps} camps</td>
                    <td className="px-6 py-4 text-gray-700">{row.shgCount} SHGs</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${
                        row.status === 'Latest' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-green-50 text-green-700 border-green-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${row.status === 'Latest' ? 'bg-orange-500 animate-pulse' : 'bg-green-500'}`} />
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <ScrollReveal>
          <h2 className="text-2xl sm:text-3xl font-black text-[#042F2E] mb-3">Request Specific Program Reports</h2>
          <p className="text-gray-500 max-w-xl mx-auto text-sm mb-6">For CSR due diligence, partnership assessment, or academic research, we can provide detailed program-specific impact documentation.</p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg shadow-orange-500/25 hover:-translate-y-0.5 transition-all"
          >
            <span>Contact Us</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </ScrollReveal>
      </section>
    </main>
  );
};

export default AnnualReports;
