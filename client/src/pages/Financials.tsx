import ScrollReveal from '../components/ScrollReveal';
import { Link } from 'react-router-dom';

const financialSummary = [
  { label: 'Total CSR Funds Received (FY 2024-25)', value: '₹12.4 Cr', note: 'From 38 corporate partners under Section 135' },
  { label: 'Program Expenditure', value: '₹10.9 Cr', note: '88% of total receipts utilized for field programs' },
  { label: 'Administrative Overhead', value: '7.2%', note: 'Well below the 15% statutory benchmark' },
  { label: 'Micro-Grants Disbursed', value: '₹3.8 Cr', note: 'To 920 women-led SHGs across 5 states' },
  { label: 'Healthcare Program Budget', value: '₹4.2 Cr', note: 'Mobile van operations, diagnostics, medicines' },
  { label: 'Education Program Budget', value: '₹2.6 Cr', note: 'Digital learning hubs, teacher training, materials' },
];

const auditedYears = [
  { fy: 'FY 2024–25', status: 'Audited', auditor: 'M/s. Sharma & Associates, CA', turnover: '₹13.1 Cr', note: 'Certified UC submitted to all CSR partners' },
  { fy: 'FY 2023–24', status: 'Audited', auditor: 'M/s. Sharma & Associates, CA', turnover: '₹9.4 Cr', note: 'GuideStar Platinum Verified' },
  { fy: 'FY 2022–23', status: 'Audited', auditor: 'M/s. Kapoor & Co., CA', turnover: '₹6.8 Cr', note: 'NITI Aayog Darpan compliant' },
  { fy: 'FY 2021–22', status: 'Audited', auditor: 'M/s. Kapoor & Co., CA', turnover: '₹4.2 Cr', note: 'FCRA return filed' },
  { fy: 'FY 2020–21', status: 'Audited', auditor: 'M/s. Verma & Partners, CA', turnover: '₹2.1 Cr', note: 'Foundation incorporation year' },
];

const breakdowns = [
  { pillar: 'Healthcare & Preventive Care', allocation: 38, color: 'bg-red-500' },
  { pillar: 'Education & Skill Development', allocation: 24, color: 'bg-blue-500' },
  { pillar: 'Women Livelihoods & SHG Support', allocation: 20, color: 'bg-green-500' },
  { pillar: 'CSR Project Administration', allocation: 11, color: 'bg-orange-500' },
  { pillar: 'Research & Impact Assessment', allocation: 7, color: 'bg-teal-600' },
];

const Financials = () => {
  return (
    <main className="bg-white overflow-hidden">
      {/* Hero */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Transparency & Governance
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Financial <span className="text-orange-400">Disclosures</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Complete financial transparency with independently audited accounts, project-wise utilization certificates, and statutory returns filed annually.
          </p>
        </div>
      </section>

      {/* FY Summary Cards */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">FY 2024–25 Highlights</span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Financial Overview</h2>
            <div className="w-16 h-1 bg-orange-500 rounded-full mt-4" />
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {financialSummary.map((item, idx) => (
            <ScrollReveal key={idx} delay={idx % 3 + 1}>
              <div className="bg-gradient-to-b from-white to-orange-50/30 border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all">
                <div className="text-3xl sm:text-4xl font-black text-[#042F2E] mb-1">{item.value}</div>
                <div className="text-sm font-bold text-gray-800 mb-1">{item.label}</div>
                <div className="text-xs text-gray-500">{item.note}</div>
              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Budget Breakdown */}
        <ScrollReveal>
          <div className="bg-[#042F2E] rounded-3xl p-8 sm:p-12 mb-16">
            <h3 className="text-2xl font-black text-white mb-8">Program-Wise Budget Allocation — FY 2024–25</h3>
            <div className="space-y-5">
              {breakdowns.map((item, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-teal-100 font-medium">{item.pillar}</span>
                    <span className="text-orange-400 font-black">{item.allocation}%</span>
                  </div>
                  <div className="w-full bg-teal-900/60 rounded-full h-2.5">
                    <div
                      className={`${item.color} h-2.5 rounded-full transition-all`}
                      style={{ width: `${item.allocation}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Audited Statements Table */}
      <section className="py-10 bg-gray-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="mb-10">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Audited Statements</span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Annual Audited Accounts</h2>
            </div>
          </ScrollReveal>
          <div className="overflow-x-auto rounded-2xl border border-gray-200/80 shadow-sm">
            <table className="w-full text-sm bg-white">
              <thead className="bg-[#042F2E] text-white">
                <tr>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Financial Year</th>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Total Turnover</th>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Statutory Auditor</th>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Status</th>
                  <th className="text-left px-6 py-4 font-bold text-xs uppercase tracking-wider">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {auditedYears.map((row, idx) => (
                  <tr key={idx} className="hover:bg-orange-50/30 transition-colors">
                    <td className="px-6 py-4 font-black text-[#042F2E]">{row.fy}</td>
                    <td className="px-6 py-4 font-bold text-orange-600">{row.turnover}</td>
                    <td className="px-6 py-4 text-gray-600">{row.auditor}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 text-xs font-bold px-2.5 py-1 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                        {row.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 p-6 bg-orange-50/80 border border-orange-200/60 rounded-2xl text-sm text-orange-950">
            <strong>Transparency Commitment:</strong> Full audited financial statements, income-expenditure accounts, and balance sheets are available on request for donors, CSR partners, and regulatory authorities. All documents are filed with the Registrar of Companies, FCRA Division (MHA), and Income Tax Department annually.
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <ScrollReveal>
          <h2 className="text-2xl sm:text-3xl font-black text-[#042F2E] mb-3">Request Audited Financial Documents</h2>
          <p className="text-gray-500 max-w-xl mx-auto text-sm mb-6">For due diligence, CSR compliance verification, or donor transparency requirements, contact our finance team.</p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg shadow-orange-500/25 hover:-translate-y-0.5 transition-all"
          >
            <span>Request Documents</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </ScrollReveal>
      </section>
    </main>
  );
};

export default Financials;
