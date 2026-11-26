import ScrollReveal from '../components/ScrollReveal';

const awards = [
  {
    year: '2025',
    title: 'Best CSR Implementation Partner — Social Impact Category',
    body: 'CII Foundation & Confederation of Indian Industry',
    description: 'Recognized for structured CSR execution across Schedule VII categories with third-party utilization audits, independent impact assessments, and zero fund diversion over three consecutive financial years.',
    tier: 'National',
  },
  {
    year: '2025',
    title: 'Excellence in Rural Healthcare Outreach Award',
    body: 'Indian Medical Association, Public Health Division',
    description: 'Awarded for operating mobile diagnostic vans across 50+ districts with over 2 lakh preventive health screenings, maintaining a 98% data quality score in patient health records.',
    tier: 'National',
  },
  {
    year: '2024',
    title: 'NITI Aayog Darpan Verified Impact Certification',
    body: 'Government of India — NITI Aayog',
    description: 'Received formal verification for the Foundation\'s impact measurement framework, including pre-project baseline surveys and post-execution third-party social impact evaluations.',
    tier: 'Government',
  },
  {
    year: '2024',
    title: 'Top 50 NGOs for Women Empowerment in India',
    body: 'NGO India Annual Rankings',
    description: 'Listed among India\'s top 50 non-governmental organizations for sustained work in women\'s livelihood development, SHG capacity building, and microfinance access in rural India.',
    tier: 'Sector',
  },
  {
    year: '2024',
    title: 'Education Innovation Award — Community Learning Hubs',
    body: 'Teach for India & Education Foundation',
    description: 'Honored for designing the Community Digital Learning Hub model, enabling first-generation learners in tribal districts to access quality remedial education without physical relocation.',
    tier: 'Sector',
  },
  {
    year: '2023',
    title: 'GuideStar India Platinum Seal of Transparency',
    body: 'GuideStar India (Credibility Alliance)',
    description: 'Awarded the highest tier transparency seal for maintaining up-to-date financial disclosures, audited accounts, governance policies, and program outcomes in the public domain.',
    tier: 'Compliance',
  },
];

const certifications = [
  { code: '12A', label: '12A Tax Exemption', body: 'Income Tax Department, GoI', desc: 'Full exemption of income from tax for charitable activities.' },
  { code: '80G', label: '80G Contributor Deduction', body: 'Income Tax Department, GoI', desc: 'All contributions eligible for 50% tax deduction under 80G.' },
  { code: 'CSR-1', label: 'CSR-1 Registration', body: 'Ministry of Corporate Affairs', desc: 'Registered CSR implementing agency for Schedule VII projects.' },
  { code: 'FCRA', label: 'FCRA Registration', body: 'Ministry of Home Affairs', desc: 'Authorized to receive and utilize foreign contributions.' },
  { code: 'S.8', label: 'Section 8 Company', body: 'Registrar of Companies', desc: 'Licensed non-profit company under Companies Act 2013.' },
  { code: 'DARPAN', label: 'NITI Aayog Darpan', body: 'NITI Aayog, GoI', desc: 'Verified unique ID for receiving government grants & FCRA.' },
];

const tierColors: Record<string, string> = {
  National: 'bg-orange-50 text-orange-700 border-orange-200',
  Government: 'bg-blue-50 text-blue-700 border-blue-200',
  Sector: 'bg-teal-50 text-teal-700 border-teal-200',
  Compliance: 'bg-purple-50 text-purple-700 border-purple-200',
};

const Awards = () => {
  return (
    <main className="bg-white overflow-hidden">
      {/* Hero */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Recognitions & Certifications
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Awards & <span className="text-orange-400">Accreditations</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Independent recognitions, government certifications, and statutory registrations that validate our institutional credibility and field impact.
          </p>
        </div>
      </section>

      {/* Awards Grid */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Institutional Awards</span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">National & Sector Recognitions</h2>
            <div className="w-16 h-1 bg-orange-500 rounded-full mt-4" />
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {awards.map((award, idx) => (
            <ScrollReveal key={idx} delay={idx % 3 + 1}>
              <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:border-orange-200 transition-all group h-full flex flex-col">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#042F2E] text-orange-400 font-black text-lg flex items-center justify-center flex-shrink-0 shadow-md">
                    {award.year.slice(2)}
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${tierColors[award.tier]}`}>
                    {award.tier}
                  </span>
                </div>
                <h3 className="text-base font-black text-[#042F2E] leading-snug mb-2 group-hover:text-orange-600 transition-colors flex-1">
                  {award.title}
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed mb-3">{award.description}</p>
                <div className="pt-3 border-t border-gray-100 flex items-center gap-2">
                  <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded border border-teal-100">{award.year}</span>
                  <span className="text-xs text-gray-500 font-medium truncate">{award.body}</span>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Statutory Certifications */}
      <section className="py-20 bg-gray-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Statutory Compliance</span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Government Registrations & Certifications</h2>
              <p className="text-gray-500 max-w-2xl mx-auto mt-3 text-sm leading-relaxed">
                All statutory registrations are current, publicly verifiable, and submitted to regulatory authorities annually.
              </p>
              <div className="w-16 h-1 bg-orange-500 rounded-full mx-auto mt-4" />
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {certifications.map((cert, idx) => (
              <ScrollReveal key={idx} delay={idx % 3 + 1}>
                <div className="bg-white rounded-2xl border border-gray-200/80 p-6 flex items-start gap-4 shadow-sm hover:shadow-md hover:border-orange-200 transition-all">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#042F2E] to-teal-700 text-orange-400 font-black text-sm flex items-center justify-center flex-shrink-0 shadow-md">
                    {cert.code}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-[#042F2E] text-sm">{cert.label}</h4>
                    <p className="text-xs text-orange-600 font-semibold mt-0.5">{cert.body}</p>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">{cert.desc}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};

export default Awards;
