import ScrollReveal from '../components/ScrollReveal';
import TeamCard from '../components/TeamCard';
import { teamMembers } from '../utils/data';

const About = () => {
  const values = [
    { icon: '01', title: 'Compassion', description: 'We lead with empathy, ensuring every initiative centers the needs and dignity of the communities we serve.' },
    { icon: '02', title: 'Transparency', description: 'Full accountability in fund utilization, impact reporting, and organizational governance at every level.' },
    { icon: '03', title: 'Sustainability', description: 'Building programs that create lasting change, not temporary fixes — empowering communities to thrive independently.' },
    { icon: '04', title: 'Collaboration', description: 'Partnering with governments, corporates, NGOs, and communities to maximize collective impact.' },
    { icon: '05', title: 'Impact-Driven', description: 'Every program is designed with measurable outcomes, tracked through rigorous monitoring and evaluation.' },
    { icon: '06', title: 'Inclusivity', description: 'Ensuring our programs reach the most marginalized — women, elderly, disabled, and economically weaker sections.' },
  ];

  const milestones = [
    { year: '2020', title: 'Foundation Established', description: 'Ashamei Foundation was incorporated with a vision to empower India\'s most vulnerable communities.' },
    { year: '2021', title: 'First Health Camp', description: 'Organized the first free medical camp, providing healthcare to over 2,000 people in rural Rajasthan.' },
    { year: '2022', title: 'Education Initiative Launched', description: 'Launched scholarship programs and learning centers in 10 underserved districts.' },
    { year: '2023', title: 'Livelihood Programs Expanded', description: 'Started women-led enterprise support and SHG formation across 50+ villages.' },
    { year: '2024', title: 'CSR Partnerships Scaled', description: 'Partnered with 100+ corporates for CSR project implementation with full compliance.' },
    { year: '2025', title: 'Financial Assistance Program', description: 'Disbursed ₹50Cr+ in microfinance, educational loans, and livelihood support.' },
  ];

  return (
    <main className="bg-white overflow-hidden">
      {/* Hero Banner (Tighter padding to fix vertical gap) */}
      <section className="bg-[#042F2E] text-white pt-28 pb-14 sm:pt-32 sm:pb-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-3.5">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Institutional Background
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Our Foundation & <span className="text-orange-400">Mission</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Incorporated under Section 8 of the Companies Act, 2013, Ashamei Foundation builds permanent healthcare, research, and livelihood infrastructure across India.
          </p>
        </div>
      </section>

      {/* Story Section (Tighter top/bottom padding to connect cleanly with Hero) */}
      <section className="py-14 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <ScrollReveal className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-gray-200 bg-gray-100">
              <img
                src="https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&w=1200&q=80"
                alt="Ashamei Foundation community planning and field execution in India"
                className="w-full h-[460px] object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#042F2E]/90 via-black/20 to-transparent flex items-end p-8">
                <p className="text-white text-lg sm:text-xl font-bold leading-snug">
                  "Building independent village institutions that thrive long after initial interventions end."
                </p>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={1} className="lg:col-span-6 space-y-6">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3.5 py-1.5 rounded-full inline-block">
              Institutional Framework
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] tracking-tight">
              Structuring Sustainable <br />
              <span className="text-orange-500">Grassroots Infrastructure</span>
            </h2>
            <div className="w-16 h-1.5 bg-orange-500 rounded-full" />
            <p className="text-gray-600 leading-relaxed text-base">
              Ashamei Foundation was established with a singular objective: to eliminate structural barriers in healthcare access, primary education, and financial security across low-income districts.
            </p>
            <p className="text-gray-600 leading-relaxed text-base">
              We operate strictly across five mandated pillars: Health Sector, Applied Research & Education, Livelihoods & Enterprise, Corporate Social Responsibility (CSR), and Revolving Financial Assistance. Over 85% of total received contributions go directly toward on-ground field execution.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="p-4 rounded-2xl bg-orange-50 border border-orange-100">
                <div className="text-2xl font-black text-orange-600">100%</div>
                <div className="text-xs font-bold text-gray-700 uppercase mt-0.5">Program Allocation</div>
              </div>
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-100">
                <div className="text-2xl font-black text-[#042F2E]">80G / 12A</div>
                <div className="text-xs font-bold text-gray-700 uppercase mt-0.5">Tax Exempt Certified</div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Values Grid */}
      <section className="py-24 bg-gradient-to-b from-orange-50/40 via-white to-orange-50/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3.5 py-1.5 rounded-full inline-block">
                Our Core Values
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E]">
                What Drives Us Every Day
              </h2>
              <div className="w-16 h-1 bg-orange-500 rounded-full mx-auto" />
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {values.map((val, index) => (
              <ScrollReveal key={index} delay={(index % 3) + 1}>
                <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm hover:shadow-xl hover:border-orange-200 transition-all group">
                  <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 font-black text-sm flex items-center justify-center mb-6 group-hover:bg-orange-500 group-hover:text-white group-hover:border-orange-500 transition-all shadow-inner">
                    {val.icon}
                  </div>
                  <h4 className="text-xl font-bold text-[#042F2E] mb-2">{val.title}</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">{val.description}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline Milestones */}
      <section className="py-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3.5 py-1.5 rounded-full inline-block">
              Our Journey
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E]">
              Milestones of Transformation
            </h2>
            <div className="w-16 h-1 bg-orange-500 rounded-full mx-auto" />
          </div>
        </ScrollReveal>

        <div className="relative border-l-4 border-orange-200 ml-4 sm:ml-32 space-y-12">
          {milestones.map((m, index) => (
            <ScrollReveal key={index}>
              <div className="relative pl-8 sm:pl-12">
                {/* Year Badge */}
                <div className="absolute -left-[42px] sm:-left-[120px] top-0 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black text-sm px-3.5 py-1 rounded-full shadow-md">
                  {m.year}
                </div>
                {/* Dot */}
                <div className="absolute -left-[9px] top-2 w-4 h-4 rounded-full bg-orange-500 border-4 border-white shadow-sm" />

                <div className="bg-white rounded-2xl border border-gray-100 shadow-md p-6 hover:shadow-lg transition-shadow">
                  <h4 className="text-lg font-bold text-[#042F2E] mb-1">{m.title}</h4>
                  <p className="text-sm text-gray-600">{m.description}</p>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Leadership Team */}
      <section className="py-24 bg-gradient-to-b from-white via-orange-50/30 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3.5 py-1.5 rounded-full inline-block">
                Leadership
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E]">
                Meet Our Team
              </h2>
              <div className="w-16 h-1 bg-orange-500 rounded-full mx-auto" />
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {teamMembers.map((member, index) => (
              <ScrollReveal key={index} delay={(index % 4) + 1}>
                <TeamCard member={member} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};

export default About;
