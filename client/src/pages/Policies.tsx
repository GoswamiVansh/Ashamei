import ScrollReveal from '../components/ScrollReveal';

const policies = [
  {
    code: 'GOV-01',
    title: 'Memorandum & Articles of Association',
    category: 'Governance',
    summary: 'Founding constitutional documents of Ashamei Foundation under Section 8 of the Companies Act 2013, defining objects, powers, and governance structure of the non-profit entity.',
    lastUpdated: 'October 2020',
    pages: '28 pages',
  },
  {
    code: 'GOV-02',
    title: 'CSR Policy — Section 135 Implementation Framework',
    category: 'CSR',
    summary: 'Governs how the Foundation executes corporate CSR mandates under Schedule VII, including fund utilization norms, reporting obligations, and partner compliance requirements.',
    lastUpdated: 'April 2024',
    pages: '22 pages',
  },
  {
    code: 'GOV-03',
    title: 'Financial Management & Internal Controls Policy',
    category: 'Finance',
    summary: 'Defines fund management protocols, internal audit requirements, project-wise accounting mandates, and the Utilization Certificate (UC) certification workflow.',
    lastUpdated: 'January 2025',
    pages: '34 pages',
  },
  {
    code: 'GOV-04',
    title: 'Safeguarding & Child Protection Policy',
    category: 'Field Operations',
    summary: 'Mandatory safeguarding framework for all field staff, volunteers, and partner organizations interacting with children, women, and vulnerable beneficiaries in project areas.',
    lastUpdated: 'July 2024',
    pages: '18 pages',
  },
  {
    code: 'GOV-05',
    title: 'Gender Equality & Anti-Discrimination Policy',
    category: 'Governance',
    summary: 'Institutional commitment to gender-responsive programming, equal opportunity employment, and zero-tolerance for discrimination in all internal and field operations.',
    lastUpdated: 'March 2024',
    pages: '14 pages',
  },
  {
    code: 'GOV-06',
    title: 'FCRA Compliance & Foreign Funds Utilization Policy',
    category: 'Legal',
    summary: 'Governs receipt, utilization, and reporting of foreign contributions under the Foreign Contribution Regulation Act 2010, including designation of accounts and annual FC-4 return filing.',
    lastUpdated: 'September 2024',
    pages: '16 pages',
  },
  {
    code: 'GOV-07',
    title: 'Whistleblower & Anti-Fraud Policy',
    category: 'Governance',
    summary: 'Provides confidential reporting mechanisms for staff, volunteers, and beneficiaries to raise concerns about financial irregularities, fraud, or misconduct without fear of retaliation.',
    lastUpdated: 'June 2023',
    pages: '12 pages',
  },
  {
    code: 'GOV-08',
    title: 'Data Privacy & Beneficiary Information Protection Policy',
    category: 'Digital',
    summary: 'Defines how beneficiary health, financial, and personal data is collected, stored, and processed in compliance with India\'s Digital Personal Data Protection Act 2023.',
    lastUpdated: 'January 2025',
    pages: '20 pages',
  },
  {
    code: 'GOV-09',
    title: 'Volunteer Engagement & Code of Conduct',
    category: 'Field Operations',
    summary: 'Comprehensive policy governing volunteer onboarding, assignment protocols, conduct standards at field sites, certification criteria, and exit procedures.',
    lastUpdated: 'April 2025',
    pages: '24 pages',
  },
];

const categoryColors: Record<string, string> = {
  Governance: 'bg-blue-50 text-blue-700 border-blue-200',
  CSR: 'bg-orange-50 text-orange-700 border-orange-200',
  Finance: 'bg-green-50 text-green-700 border-green-200',
  'Field Operations': 'bg-teal-50 text-teal-700 border-teal-200',
  Legal: 'bg-purple-50 text-purple-700 border-purple-200',
  Digital: 'bg-gray-50 text-gray-700 border-gray-200',
};

const Policies = () => {
  return (
    <main className="bg-white overflow-hidden">
      {/* Hero */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Institutional Governance
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Policies & <span className="text-orange-400">Frameworks</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Publicly available governance documents, compliance frameworks, and operational policies that define how Ashamei Foundation functions and upholds institutional integrity.
          </p>
        </div>
      </section>

      {/* Policy List */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Policy Library</span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Governance Documents</h2>
            <p className="text-gray-500 max-w-2xl mt-3 text-sm leading-relaxed">
              All policies are reviewed annually by the Board of Directors and available for public download. Contact us to request physical copies.
            </p>
            <div className="w-16 h-1 bg-orange-500 rounded-full mt-4" />
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {policies.map((policy, idx) => (
            <ScrollReveal key={idx} delay={idx % 2 + 1}>
              <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:border-orange-200 transition-all group h-full flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#042F2E] text-orange-400 font-black text-xs flex items-center justify-center flex-shrink-0 shadow-sm">
                      {policy.code}
                    </span>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${categoryColors[policy.category] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                      {policy.category}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 font-medium whitespace-nowrap">{policy.pages}</span>
                </div>

                <h3 className="text-base font-black text-[#042F2E] leading-snug mb-2 group-hover:text-orange-600 transition-colors flex-1">
                  {policy.title}
                </h3>
                <p className="text-xs text-gray-600 leading-relaxed mb-4">{policy.summary}</p>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-xs text-gray-400">Last updated: <span className="font-semibold text-gray-600">{policy.lastUpdated}</span></span>
                  <button className="flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-orange-600 transition-colors">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download PDF
                  </button>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Note */}
        <ScrollReveal>
          <div className="mt-10 p-6 bg-teal-50/80 border border-teal-200/60 rounded-2xl text-sm text-teal-900">
            <strong>Governance Note:</strong> All policies listed above are adopted by the Board of Directors and reviewed at minimum every 12 months. Non-compliance with any stated policy by staff, volunteers, or partners may result in suspension of engagement and, where warranted, legal action.
          </div>
        </ScrollReveal>
      </section>
    </main>
  );
};

export default Policies;
