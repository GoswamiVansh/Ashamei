import { useState, useEffect, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import ScrollReveal from '../components/ScrollReveal';
import ContactForm from '../components/ContactForm';
import NewsletterForm from '../components/NewsletterForm';
import { api } from '../utils/api';
import type { ApiResponse } from '../types';

type EngagementTab = 'volunteer' | 'partnership' | 'csr' | 'contact';
type FormTab = Exclude<EngagementTab, 'contact'>;

const GetInvolved = () => {
  const location = useLocation();
  // `/contact` renders this same page with the enquiry track pre-selected, so
  // every existing link across the site keeps working after the merge.
  const [activeTab, setActiveTab] = useState<EngagementTab>(
    location.pathname === '/contact' ? 'contact' : 'volunteer'
  );

  // Set initial tab from URL hash if present
  useEffect(() => {
    if (location.hash === '#partnership' || location.hash === '#institutional') {
      setActiveTab('partnership');
      scrollToContent();
    } else if (location.hash === '#csr' || location.hash === '#csr-collaboration') {
      setActiveTab('csr');
      scrollToContent();
    } else if (location.hash === '#volunteer' || location.hash === '#volunteer-form') {
      setActiveTab('volunteer');
      scrollToContent();
    } else if (location.hash === '#contact' || location.hash === '#enquiry') {
      setActiveTab('contact');
      scrollToContent();
    }
  }, [location.hash]);

  const scrollToContent = () => {
    setTimeout(() => {
      const el = document.getElementById('engagement-content');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);
  };

  const handleCardClick = (tab: EngagementTab) => {
    setActiveTab(tab);
    scrollToContent();
  };

  // ─── Volunteer Form State ───
  const [volunteerData, setVolunteerData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    city: '',
    interests: [] as string[],
    experience: '',
    availability: '',
    message: '',
  });

  // ─── Partnership Form State ───
  const [partnershipData, setPartnershipData] = useState({
    orgName: '',
    orgType: '',
    contactName: '',
    email: '',
    phone: '',
    website: '',
    focusAreas: [] as string[],
    scope: '',
    message: '',
  });

  // ─── CSR Form State ───
  const [csrData, setCsrData] = useState({
    companyName: '',
    cin: '',
    contactPerson: '',
    designation: '',
    email: '',
    phone: '',
    budget: '',
    csrPillars: [] as string[],
    notes: '',
  });

  // ─── Status & Loading States ───
  const [loading, setLoading] = useState<Record<FormTab, boolean>>({
    volunteer: false,
    partnership: false,
    csr: false,
  });
  const [status, setStatus] = useState<{ tab: FormTab; type: 'success' | 'error'; message: string } | null>(null);

  // ─── Options Lists ───
  const volunteerInterestOptions = [
    'Healthcare & Medical Camps',
    'Education & Mentorship',
    'Livelihood & SHG Training',
    'Policy & Social Research',
    'CSR Compliance & Fundraising',
    'Media & Communication',
    'Field Operations',
    'Administrative Support',
  ];

  const partnershipFocusOptions = [
    'Primary Healthcare & Mobile Clinics',
    'Rural Learning Hubs & Scholarships',
    'Women SHG Federation & Micro-Grants',
    'Applied Social Science Research',
    'Joint Grassroots Project Execution',
  ];

  const csrPillarOptions = [
    'Schedule VII: Healthcare & Preventive Medicine',
    'Schedule VII: Education & First-Generation Tuition Grants',
    'Schedule VII: Rural Livelihoods & Women Empowerment',
    'Schedule VII: Environmental Sustainability & Clean Water',
    'Revolving Financial Assistance & Emergency Micro-Grants',
  ];

  // ─── Toggle Handlers ───
  const handleVolunteerInterestToggle = (interest: string) => {
    setVolunteerData((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
    }));
  };

  const handlePartnershipFocusToggle = (area: string) => {
    setPartnershipData((prev) => ({
      ...prev,
      focusAreas: prev.focusAreas.includes(area)
        ? prev.focusAreas.filter((i) => i !== area)
        : [...prev.focusAreas, area],
    }));
  };

  const handleCsrPillarToggle = (pillar: string) => {
    setCsrData((prev) => ({
      ...prev,
      csrPillars: prev.csrPillars.includes(pillar)
        ? prev.csrPillars.filter((i) => i !== pillar)
        : [...prev.csrPillars, pillar],
    }));
  };

  // ─── Submit Handlers ───
  const handleVolunteerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading((prev) => ({ ...prev, volunteer: true }));
    setStatus(null);

    try {
      const response = await api.post<ApiResponse>('/volunteer', volunteerData);
      if (response.success) {
        setStatus({ tab: 'volunteer', type: 'success', message: response.message || 'Application submitted successfully! Our volunteer coordinator will reach out soon.' });
        setVolunteerData({
          firstName: '', lastName: '', email: '', phone: '', city: '',
          interests: [], experience: '', availability: '', message: ''
        });
      } else {
        setStatus({ tab: 'volunteer', type: 'error', message: response.error || 'Something went wrong' });
      }
    } catch {
      setStatus({ tab: 'volunteer', type: 'error', message: 'Failed to submit application. Please check your network or try again later.' });
    } finally {
      setLoading((prev) => ({ ...prev, volunteer: false }));
    }
  };

  const handlePartnershipSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading((prev) => ({ ...prev, partnership: true }));
    setStatus(null);

    try {
      const response = await api.post<ApiResponse>('/partnership', partnershipData);
      if (response.success) {
        setStatus({ tab: 'partnership', type: 'success', message: response.message || 'Institutional partnership proposal received! Our partnership director will connect with you.' });
        setPartnershipData({
          orgName: '', orgType: '', contactName: '', email: '', phone: '',
          website: '', focusAreas: [], scope: '', message: ''
        });
      } else {
        setStatus({ tab: 'partnership', type: 'error', message: response.error || 'Something went wrong' });
      }
    } catch {
      setStatus({ tab: 'partnership', type: 'error', message: 'Failed to submit partnership proposal. Please try again later.' });
    } finally {
      setLoading((prev) => ({ ...prev, partnership: false }));
    }
  };

  const handleCsrSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading((prev) => ({ ...prev, csr: true }));
    setStatus(null);

    try {
      const response = await api.post<ApiResponse>('/csr', csrData);
      if (response.success) {
        setStatus({ tab: 'csr', type: 'success', message: response.message || 'CSR collaboration mandate received! Our statutory audit & compliance team will share utilization schedules shortly.' });
        setCsrData({
          companyName: '', cin: '', contactPerson: '', designation: '',
          email: '', phone: '', budget: '', csrPillars: [], notes: ''
        });
      } else {
        setStatus({ tab: 'csr', type: 'error', message: response.error || 'Something went wrong' });
      }
    } catch {
      setStatus({ tab: 'csr', type: 'error', message: 'Failed to submit CSR inquiry. Please try again later.' });
    } finally {
      setLoading((prev) => ({ ...prev, csr: false }));
    }
  };

  const waysToHelp = [
    {
      id: 'volunteer' as EngagementTab,
      icon: '01',
      title: 'Volunteer Your Time',
      desc: 'Join our on-ground activities across medical camps, teaching centers, or administrative operations.',
      cta: 'Apply & View Details ↓',
      color: 'from-orange-500 to-amber-500',
      borderColor: 'border-orange-500',
      activeBg: 'bg-orange-50/60',
    },
    {
      id: 'partnership' as EngagementTab,
      icon: '02',
      title: 'Institutional Partnership',
      desc: 'Collaborate with us as an NGO partner, academic institution, or civic body for collective impact.',
      cta: 'Partner With Us ↓',
      color: 'from-teal-600 to-emerald-600',
      borderColor: 'border-teal-600',
      activeBg: 'bg-teal-50/60',
    },
    {
      id: 'csr' as EngagementTab,
      icon: '03',
      title: 'CSR Collaboration',
      desc: 'Fulfill your company’s Section 135 CSR mandate with verified social impact projects and full reporting.',
      cta: 'Explore CSR ↓',
      color: 'from-[#042F2E] to-teal-800',
      borderColor: 'border-[#042F2E]',
      activeBg: 'bg-gray-50',
    },
    {
      id: 'contact' as EngagementTab,
      icon: '04',
      title: 'General Enquiry',
      desc: 'Questions about our programs, donations, or reports? Reach our coordination desk directly.',
      cta: 'Contact Us ↓',
      color: 'from-sky-600 to-indigo-600',
      borderColor: 'border-sky-600',
      activeBg: 'bg-sky-50/60',
    },
  ];

  const contactCards = [
    { icon: 'HQ', title: 'Headquarters', desc: 'New Delhi, India', detail: 'Serving 50+ districts nationwide' },
    { icon: 'MAIL', title: 'Email Address', desc: 'info@ashamei.org', detail: 'For general inquiries & partnerships' },
    { icon: 'TEL', title: 'Phone Number', desc: '+91 11 XXXX XXXX', detail: 'Mon - Sat, 9:00 AM to 6:00 PM IST' },
    { icon: 'CSR', title: 'CSR Helpdesk', desc: 'csr@ashamei.org', detail: 'Section 135 compliance support' },
  ];

  const faqs = [
    {
      q: 'How can I donate to Ashamei Foundation?',
      a: 'You can donate securely online via our Donate page using UPI, net banking, credit/debit cards, or bank transfer. We accept one-time and recurring monthly contributions.',
    },
    {
      q: 'Is my donation eligible for tax exemption under Section 80G?',
      a: 'Yes! Ashamei Foundation is registered under Section 80G and 12A of the Income Tax Act. Every donor receives an official tax exemption receipt along with an annual utilization summary.',
    },
    {
      q: 'How does Ashamei Foundation ensure transparency & accountability?',
      a: 'We maintain stringent project-wise accounting, independent statutory audits, and open impact assessment reporting. Over 85% of total funds directly power our ground programs.',
    },
    {
      q: 'Can corporate entities partner with Ashamei for customized CSR projects?',
      a: 'Absolutely. We are a Section 8 Company fully compliant with Section 135 of the Companies Act, 2013. We work with corporate partners to co-design and execute high-impact community programs.',
    },
    {
      q: 'How can I volunteer if I don’t live near a project site?',
      a: 'We offer flexible remote volunteering opportunities across research, translation, curriculum development, digital marketing, and fundraising support. Select the Volunteer track above to apply.',
    },
  ];

  return (
    <main className="bg-white overflow-hidden">
      {/* Hero Banner */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Volunteer, CSR & Contact
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Partner With Our <span className="text-orange-400">Field Operations</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Volunteer on-ground, collaborate as an institutional ally, support our Section 135 CSR projects, or simply send us a question — pick the track that fits and we will route it to the right desk.
          </p>
        </div>
      </section>

      {/* 3 Ways to Help Grid (Interactive Selection) right below Hero without duplicate header */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {waysToHelp.map((way, index) => {
            const isSelected = activeTab === way.id;
            return (
              <ScrollReveal key={way.id} delay={index + 1}>
                <div
                  onClick={() => handleCardClick(way.id)}
                  className={`rounded-3xl border-2 p-6 lg:p-7 shadow-lg hover:shadow-2xl transition-all flex flex-col h-full cursor-pointer group ${
                    isSelected
                      ? `${way.borderColor} ${way.activeBg} ring-4 ring-orange-200/50 scale-[1.02]`
                      : 'border-gray-100 bg-white hover:border-orange-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${way.color} text-white flex items-center justify-center text-base font-black tracking-wider shadow-md flex-shrink-0 group-hover:scale-110 transition-transform`}>
                      {way.icon}
                    </div>
                    {isSelected && (
                      <span className="bg-orange-500 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm flex-shrink-0">
                        Selected
                      </span>
                    )}
                  </div>
                  {/* 2 x line-height in em, so 1- and 2-line titles reserve the same box */}
                  <h3 className="text-xl font-black text-[#042F2E] mb-2.5 leading-snug min-h-[2.75em] group-hover:text-orange-600 transition-colors">
                    {way.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed mb-6 flex-grow text-sm">
                    {way.desc}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCardClick(way.id);
                    }}
                    className={`w-full h-11 flex-shrink-0 inline-flex items-center justify-center font-bold text-xs uppercase tracking-wider rounded-xl transition-all text-center ${
                      isSelected
                        ? 'bg-orange-500 text-white shadow-md hover:bg-orange-600'
                        : 'bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 group-hover:border-orange-400'
                    }`}
                  >
                    {way.cta}
                  </button>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Dynamic Content & Form Section */}
      <section id="engagement-content" className="py-24 bg-gradient-to-b from-gray-50 via-white to-orange-50/30 scroll-mt-24 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Tab Selection Header Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5 mb-16">
            {waysToHelp.map((way) => {
              const isActive = activeTab === way.id;
              return (
                <button
                  key={way.id}
                  type="button"
                  onClick={() => setActiveTab(way.id)}
                  className={`group flex items-center gap-3 px-7 py-4 rounded-2xl font-black text-sm sm:text-base transition-all duration-300 transform ${
                    isActive
                      ? 'bg-gradient-to-r from-[#042F2E] to-teal-900 text-white shadow-[0_12px_30px_rgba(4,47,46,0.3)] ring-2 ring-orange-400 scale-105'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80 hover:border-orange-300 shadow-sm hover:shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  <span className={`w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center flex-shrink-0 transition-all ${
                    isActive
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-orange-50 text-orange-600 group-hover:bg-orange-100'
                  }`}>
                    {way.icon}
                  </span>
                  <span className="tracking-tight">{way.title}</span>
                </button>
              );
            })}
          </div>

          {/* ─── TAB 1: VOLUNTEER YOUR TIME ─── */}
          {activeTab === 'volunteer' && (
            <motion.div
              key="volunteer-panel"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
            >
              {/* Left Column: Rich Content */}
              <div className="lg:col-span-5 space-y-8 bg-white p-8 sm:p-10 rounded-3xl border border-gray-200/80 shadow-md">
                <div className="space-y-3">
                  <span className="px-3.5 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-extrabold uppercase tracking-wider">
                    Grassroots Engagement
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#042F2E] tracking-tight">
                    Why Volunteer With Ashamei?
                  </h3>
                  <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                    By volunteering with us, you work directly at our field check-up clinics, rural learning centers, and self-help group workshops without any middle agencies. Your hours directly empower underserved communities.
                  </p>
                </div>

                <div className="space-y-5 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Key Volunteering Highlights:
                  </h4>
                  <div className="space-y-4">
                    {[
                      { icon: '01', title: 'Healthcare Camps & Diagnostic Vans', desc: 'Assist medical officers with patient registration, vital checks, and medicine distribution in rural screening camps.' },
                      { icon: '02', title: 'Remedial Education & Tutoring', desc: 'Mentor first-generation school learners at our digital community learning hubs on weekends or evenings.' },
                      { icon: '03', title: 'Women SHG & Livelihood Support', desc: 'Support rural women artisans with product cataloging, basic accounting, and financial literacy workshops.' },
                      { icon: '04', title: 'Formal Certification & Recommendation', desc: 'Receive audited volunteer certificates and recommendation letters upon completion of your committed service hours.' },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-start gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-100/80">
                        <span className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 font-black text-xs flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">{item.icon}</span>
                        <div>
                          <h5 className="font-bold text-[#042F2E] text-sm sm:text-base">{item.title}</h5>
                          <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-orange-50/80 border border-orange-200/60 text-xs sm:text-sm text-orange-950 font-medium">
                  <strong>Flexible Commitment:</strong> Whether you can contribute 4 hours a weekend or join a full-time 3-month summer fellowship, our coordinators align your tasks with your personal schedule.
                </div>
              </div>

              {/* Right Column: Volunteer Form */}
              <div className="lg:col-span-7">
                <form onSubmit={handleVolunteerSubmit} className="bg-gradient-to-b from-white via-white to-orange-50/30 rounded-[2rem] shadow-[0_20px_60px_rgba(249,115,22,0.12)] border border-orange-100/80 p-8 sm:p-12 space-y-8 relative overflow-hidden">
                  {/* Subtle Top-Right Decorative Glow */}
                  <div className="absolute -top-24 -right-24 w-64 h-64 bg-gradient-to-br from-orange-400/10 to-amber-400/10 rounded-full blur-3xl pointer-events-none" />

                  <div className="space-y-2 relative z-10">
                    <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-extrabold uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                      Grassroots Engagement
                    </span>
                    <h3 className="text-2xl sm:text-4xl font-black text-[#042F2E] tracking-tight">Volunteer Application Form</h3>
                    <p className="text-sm sm:text-base text-gray-600 leading-relaxed">Join hands directly with our field teams across India. Your skills directly shape local self-reliance.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                    <div className="space-y-2">
                      <label htmlFor="vol-fn" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">First Name <span className="text-orange-500">*</span></label>
                      <input
                        type="text"
                        id="vol-fn"
                        placeholder="e.g. Aarav"
                        value={volunteerData.firstName}
                        onChange={(e) => setVolunteerData({ ...volunteerData, firstName: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-orange-500 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="vol-ln" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Last Name <span className="text-orange-500">*</span></label>
                      <input
                        type="text"
                        id="vol-ln"
                        placeholder="e.g. Sharma"
                        value={volunteerData.lastName}
                        onChange={(e) => setVolunteerData({ ...volunteerData, lastName: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-orange-500 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/15 transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                    <div className="space-y-2">
                      <label htmlFor="vol-email" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Email Address <span className="text-orange-500">*</span></label>
                      <input
                        type="email"
                        id="vol-email"
                        placeholder="aarav@example.com"
                        value={volunteerData.email}
                        onChange={(e) => setVolunteerData({ ...volunteerData, email: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-orange-500 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="vol-phone" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Phone / WhatsApp <span className="text-orange-500">*</span></label>
                      <input
                        type="tel"
                        id="vol-phone"
                        placeholder="+91 XXXXX XXXXX"
                        value={volunteerData.phone}
                        onChange={(e) => setVolunteerData({ ...volunteerData, phone: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-orange-500 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/15 transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                    <div className="space-y-2">
                      <label htmlFor="vol-city" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Current City <span className="text-orange-500">*</span></label>
                      <input
                        type="text"
                        id="vol-city"
                        placeholder="New Delhi, Jaipur, Mumbai, etc."
                        value={volunteerData.city}
                        onChange={(e) => setVolunteerData({ ...volunteerData, city: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-orange-500 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="vol-avail" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Availability <span className="text-orange-500">*</span></label>
                      <select
                        id="vol-avail"
                        value={volunteerData.availability}
                        onChange={(e) => setVolunteerData({ ...volunteerData, availability: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-orange-500 rounded-2xl px-4.5 py-3.5 text-sm font-semibold text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/15 transition-all shadow-sm"
                      >
                        <option value="">Select availability</option>
                        <option value="Weekdays">Weekdays (Morning/Afternoon)</option>
                        <option value="Weekends">Weekends Only</option>
                        <option value="Both">Both Weekdays & Weekends</option>
                        <option value="Flexible / Remote">Flexible / Remote Support</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3 relative z-10">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Select Areas of Interest <span className="text-orange-500">*</span></label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {volunteerInterestOptions.map((interest) => {
                        const isChecked = volunteerData.interests.includes(interest);
                        return (
                          <label
                            key={interest}
                            onClick={() => handleVolunteerInterestToggle(interest)}
                            className={`flex items-center gap-3.5 p-4 rounded-2xl border cursor-pointer transition-all duration-200 text-sm ${
                              isChecked
                                ? 'bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-orange-500/5 border-2 border-orange-500 text-orange-950 shadow-md font-bold -translate-y-0.5'
                                : 'bg-slate-50/70 hover:bg-white border-slate-200 text-slate-700 hover:border-slate-300 font-medium'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-lg flex items-center justify-center transition-all ${
                              isChecked ? 'bg-orange-500 text-white shadow-sm scale-110' : 'bg-white border border-slate-300'
                            }`}>
                              {isChecked && (
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                            <span className="leading-snug">{interest}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 relative z-10">
                    <label htmlFor="vol-exp" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E]">Relevant Skills & Experience <span className="text-slate-400 font-normal">(Optional)</span></label>
                    <textarea
                      id="vol-exp"
                      rows={3}
                      placeholder="Tell us briefly about your background, expertise, or any prior volunteering experience..."
                      value={volunteerData.experience}
                      onChange={(e) => setVolunteerData({ ...volunteerData, experience: e.target.value })}
                      className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-orange-500 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/15 transition-all shadow-sm resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading.volunteer}
                    className="w-full relative group overflow-hidden bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 text-white font-black py-4.5 px-6 rounded-2xl shadow-[0_12px_30px_rgba(249,115,22,0.35)] hover:shadow-[0_18px_40px_rgba(249,115,22,0.45)] transition-all duration-300 transform hover:-translate-y-0.5 text-base uppercase tracking-wider disabled:opacity-50"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {loading.volunteer ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span>Submitting Application...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Volunteer Application</span>
                          <svg className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                          </svg>
                        </>
                      )}
                    </span>
                  </button>

                  {status && status.tab === 'volunteer' && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-4.5 rounded-2xl text-sm font-semibold flex items-center gap-3 relative z-10 ${
                        status.type === 'success'
                          ? 'bg-emerald-50 text-emerald-950 border border-emerald-200 shadow-sm'
                          : 'bg-rose-50 text-rose-950 border border-rose-200 shadow-sm'
                      }`}
                    >
                      <span>{status.message}</span>
                    </motion.div>
                  )}
                </form>
              </div>
            </motion.div>
          )}

          {/* ─── TAB 2: INSTITUTIONAL PARTNERSHIP ─── */}
          {activeTab === 'partnership' && (
            <motion.div
              key="partnership-panel"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
            >
              {/* Left Column: Rich Content from Statutory Charter */}
              <div className="lg:col-span-5 space-y-8 bg-white p-8 sm:p-10 rounded-3xl border border-gray-200/80 shadow-md">
                <div className="space-y-3">
                  <span className="px-3.5 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-extrabold uppercase tracking-wider">
                    Institutional Synergy
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#042F2E] tracking-tight">
                    Collaborate for Collective Impact
                  </h3>
                  <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                    Consistent with our foundational charter and statutory objects, Ashamei Foundation partners with verified NGOs, academic research bodies, community trusts, and civic agencies to expand grassroots reach and program execution.
                  </p>
                </div>

                <div className="space-y-5 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Our Statutory Partnership Pillars:
                  </h4>
                  <div className="space-y-4">
                    {[
                      { icon: '01', title: 'Program Execution Funding & Advances', desc: 'To provide advances or funding support for program execution to implementing partners, NGOs, trusts, and institutions, subject to appropriate agreements and utilization tracking.' },
                      { icon: '02', title: 'Livelihood & Self-Help Group Mentoring', desc: 'Providing object-linked financial assistance, capacity building, and enterprise development training to women-led SHGs and rural cooperatives.' },
                      { icon: '03', title: 'Applied Research & Academic Studies', desc: 'Partnering with universities and social science departments to conduct baseline school dropout analyses and public health policy studies.' },
                      { icon: '04', title: 'Monitored Governance & Safeguards', desc: 'All financial assistance and joint projects operate under structured agreements, regular milestone verification, and independent utilization audits.' },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-start gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-100/80">
                        <span className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 font-black text-xs flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">{item.icon}</span>
                        <div>
                          <h5 className="font-bold text-[#042F2E] text-sm sm:text-base">{item.title}</h5>
                          <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-teal-50/80 border border-teal-200/60 text-xs sm:text-sm text-teal-950 font-medium">
                  <strong>Verification Mandate:</strong> Partner institutions must hold valid statutory registrations (such as Section 8, Trust Deed, 12A, 80G, or NITI Aayog Darpan registration) to receive financial advances or grant funding.
                </div>
              </div>

              {/* Right Column: Institutional Partnership Inquiry Form */}
              <div className="lg:col-span-7">
                <form onSubmit={handlePartnershipSubmit} className="bg-gradient-to-b from-white via-white to-teal-50/30 rounded-[2rem] shadow-[0_20px_60px_rgba(13,148,136,0.12)] border border-teal-100/80 p-8 sm:p-12 space-y-8 relative overflow-hidden">
                  {/* Subtle Top-Right Decorative Glow */}
                  <div className="absolute -top-24 -right-24 w-64 h-64 bg-gradient-to-br from-teal-500/10 to-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

                  <div className="space-y-2 relative z-10">
                    <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-extrabold uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
                      Institutional Mandate • Inquiry
                    </span>
                    <h3 className="text-2xl sm:text-4xl font-black text-[#042F2E] tracking-tight">Institutional Partnership Form</h3>
                    <p className="text-sm sm:text-base text-gray-600 leading-relaxed">Submit your organization details to explore joint project execution, capacity building, or field research.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                    <div className="space-y-2">
                      <label htmlFor="part-org" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Organization Name <span className="text-teal-600">*</span></label>
                      <input
                        type="text"
                        id="part-org"
                        placeholder="Registered NGO / Institution Name"
                        value={partnershipData.orgName}
                        onChange={(e) => setPartnershipData({ ...partnershipData, orgName: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-teal-600 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-600/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="part-type" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Organization Type <span className="text-teal-600">*</span></label>
                      <select
                        id="part-type"
                        value={partnershipData.orgType}
                        onChange={(e) => setPartnershipData({ ...partnershipData, orgType: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-teal-600 rounded-2xl px-4.5 py-3.5 text-sm font-semibold text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-600/15 transition-all shadow-sm"
                      >
                        <option value="">Select organization type</option>
                        <option value="NGO / Society / Trust">Registered NGO / Society / Trust</option>
                        <option value="Academic / Research Institution">Academic / Research Institution</option>
                        <option value="Civic Body / Government Agency">Civic Body / Government Agency</option>
                        <option value="Community Self-Help Federation">Community Self-Help Federation (SHG)</option>
                        <option value="International Agency / Foundation">International Agency / Foundation</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 relative z-10">
                    <div className="space-y-2">
                      <label htmlFor="part-cname" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Contact Person <span className="text-teal-600">*</span></label>
                      <input
                        type="text"
                        id="part-cname"
                        placeholder="Full Name & Designation"
                        value={partnershipData.contactName}
                        onChange={(e) => setPartnershipData({ ...partnershipData, contactName: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-teal-600 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-600/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="part-email" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Official Email <span className="text-teal-600">*</span></label>
                      <input
                        type="email"
                        id="part-email"
                        placeholder="official@org.org"
                        value={partnershipData.email}
                        onChange={(e) => setPartnershipData({ ...partnershipData, email: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-teal-600 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-600/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="part-phone" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Phone / WhatsApp <span className="text-teal-600">*</span></label>
                      <input
                        type="tel"
                        id="part-phone"
                        placeholder="+91 XXXXX XXXXX"
                        value={partnershipData.phone}
                        onChange={(e) => setPartnershipData({ ...partnershipData, phone: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-teal-600 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-600/15 transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 relative z-10">
                    <label htmlFor="part-web" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E]">Website or NITI Aayog Profile URL <span className="text-slate-400 font-normal">(Optional)</span></label>
                    <input
                      type="text"
                      id="part-web"
                      placeholder="https://your-organization.org"
                      value={partnershipData.website}
                      onChange={(e) => setPartnershipData({ ...partnershipData, website: e.target.value })}
                      className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-teal-600 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-600/15 transition-all shadow-sm"
                    />
                  </div>

                  <div className="space-y-3 relative z-10">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Select Partnership Focus Areas <span className="text-teal-600">*</span></label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {partnershipFocusOptions.map((area) => {
                        const isChecked = partnershipData.focusAreas.includes(area);
                        return (
                          <label
                            key={area}
                            onClick={() => handlePartnershipFocusToggle(area)}
                            className={`flex items-center gap-3.5 p-4 rounded-2xl border cursor-pointer transition-all duration-200 text-sm ${
                              isChecked
                                ? 'bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-teal-500/5 border-2 border-teal-600 text-teal-950 shadow-md font-bold -translate-y-0.5'
                                : 'bg-slate-50/70 hover:bg-white border-slate-200 text-slate-700 hover:border-slate-300 font-medium'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-lg flex items-center justify-center transition-all ${
                              isChecked ? 'bg-teal-600 text-white shadow-sm scale-110' : 'bg-white border border-slate-300'
                            }`}>
                              {isChecked && (
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                            <span className="leading-snug">{area}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 relative z-10">
                    <label htmlFor="part-scope" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Proposed Scope of Partnership & Objectives <span className="text-teal-600">*</span></label>
                    <textarea
                      id="part-scope"
                      rows={4}
                      placeholder="Describe your target community, geographical districts, proposed joint interventions, or program execution funding requirements..."
                      value={partnershipData.scope}
                      onChange={(e) => setPartnershipData({ ...partnershipData, scope: e.target.value })}
                      required
                      className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-teal-600 rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-600/15 transition-all shadow-sm resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading.partnership}
                    className="w-full relative group overflow-hidden bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-700 hover:from-teal-700 hover:to-emerald-700 text-white font-black py-4.5 px-6 rounded-2xl shadow-[0_12px_30px_rgba(13,148,136,0.35)] hover:shadow-[0_18px_40px_rgba(13,148,136,0.45)] transition-all duration-300 transform hover:-translate-y-0.5 text-base uppercase tracking-wider disabled:opacity-50"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {loading.partnership ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span>Submitting Proposal...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Institutional Partnership Proposal</span>
                          <svg className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                          </svg>
                        </>
                      )}
                    </span>
                  </button>

                  {status && status.tab === 'partnership' && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-4.5 rounded-2xl text-sm font-semibold flex items-center gap-3 relative z-10 ${
                        status.type === 'success'
                          ? 'bg-emerald-50 text-emerald-950 border border-emerald-200 shadow-sm'
                          : 'bg-rose-50 text-rose-950 border border-rose-200 shadow-sm'
                      }`}
                    >
                      <span>{status.message}</span>
                    </motion.div>
                  )}
                </form>
              </div>
            </motion.div>
          )}

          {/* ─── TAB 3: CSR COLLABORATION ─── */}
          {activeTab === 'csr' && (
            <motion.div
              key="csr-panel"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
            >
              {/* Left Column: Statutory CSR Framework Content */}
              <div className="lg:col-span-5 space-y-8 bg-white p-8 sm:p-10 rounded-3xl border border-gray-200/80 shadow-md">
                <div className="space-y-3">
                  <span className="px-3.5 py-1 rounded-full bg-[#042F2E] text-teal-300 text-xs font-extrabold uppercase tracking-wider">
                    Schedule VII Compliance
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#042F2E] tracking-tight">
                    Section 135 CSR Projects
                  </h3>
                  <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                    Ashamei Foundation executes verified Corporate Social Responsibility (CSR) projects in strict accordance with Section 135 of the Companies Act, 2013, the Companies (CSR Policy) Rules, 2014, and Schedule VII guidelines.
                  </p>
                </div>

                <div className="space-y-5 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Why Corporate Leaders Trust Ashamei:
                  </h4>
                  <div className="space-y-4">
                    {[
                      { icon: '01', title: 'Schedule VII & Section 135 Compliant', desc: 'All projects align strictly with statutory Schedule VII categories, including healthcare, education, livelihoods, and sanitation.' },
                      { icon: '02', title: 'Project-Wise Accounts & Audited UCs', desc: 'We maintain separate records, project-wise accounting, and deliver quarterly Utilization Certificates (UCs) certified by independent Chartered Accountants.' },
                      { icon: '03', title: 'Baseline Surveys & Impact Assessment', desc: 'Every CSR intervention undergoes pre-project baseline field surveys and post-execution third-party social impact evaluations.' },
                      { icon: '04', title: 'Full Statutory 80G & 12A Benefits', desc: 'As a registered Section 8 non-profit with active CSR-1 registration, your contributions qualify for complete statutory reporting and tax benefits.' },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-start gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-100/80">
                        <span className="w-8 h-8 rounded-xl bg-[#042F2E] text-orange-400 font-black text-xs flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">{item.icon}</span>
                        <div>
                          <h5 className="font-bold text-[#042F2E] text-sm sm:text-base">{item.title}</h5>
                          <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#042F2E] text-white text-xs sm:text-sm font-medium space-y-2">
                  <div className="font-black uppercase tracking-wider text-orange-400">Statutory Assurance</div>
                  <p className="text-teal-100 leading-relaxed">
                    "CSR funds received by the Company shall be utilized strictly for approved CSR activities and shall not be applied for any purpose inconsistent with the objects of the Company." — Statutory Governance Charter
                  </p>
                </div>
              </div>

              {/* Right Column: CSR Collaboration Proposal Form */}
              <div className="lg:col-span-7">
                <form onSubmit={handleCsrSubmit} className="bg-gradient-to-b from-white via-white to-slate-50/60 rounded-[2rem] shadow-[0_20px_60px_rgba(4,47,46,0.15)] border border-slate-200 p-8 sm:p-12 space-y-8 relative overflow-hidden">
                  {/* Subtle Top-Right Corporate Seal Glow */}
                  <div className="absolute -top-24 -right-24 w-72 h-72 bg-gradient-to-br from-[#042F2E]/10 to-orange-500/10 rounded-full blur-3xl pointer-events-none" />

                  <div className="space-y-2 relative z-10">
                    <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#042F2E] text-orange-400 text-xs font-extrabold uppercase tracking-wider shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                      Corporate Mandate • Section 135
                    </span>
                    <h3 className="text-2xl sm:text-4xl font-black text-[#042F2E] tracking-tight">CSR Project Mandate Inquiry</h3>
                    <p className="text-sm sm:text-base text-gray-600 leading-relaxed">Provide your corporate CSR details to receive audited project proposals, baseline metrics, and utilization schedules.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                    <div className="space-y-2">
                      <label htmlFor="csr-comp" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Company / Corporate Name <span className="text-orange-500">*</span></label>
                      <input
                        type="text"
                        id="csr-comp"
                        placeholder="Registered Corporate Entity Name"
                        value={csrData.companyName}
                        onChange={(e) => setCsrData({ ...csrData, companyName: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-[#042F2E] rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#042F2E]/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="csr-cin" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E]">Corporate CIN / CSR Reg No. <span className="text-slate-400 font-normal">(Optional)</span></label>
                      <input
                        type="text"
                        id="csr-cin"
                        placeholder="LXXXXXXXXXXXXXXX / CSR000XXXX"
                        value={csrData.cin}
                        onChange={(e) => setCsrData({ ...csrData, cin: e.target.value })}
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-[#042F2E] rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#042F2E]/15 transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                    <div className="space-y-2">
                      <label htmlFor="csr-cp" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Authorized Contact Person <span className="text-orange-500">*</span></label>
                      <input
                        type="text"
                        id="csr-cp"
                        placeholder="CSR Head / Director Name"
                        value={csrData.contactPerson}
                        onChange={(e) => setCsrData({ ...csrData, contactPerson: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-[#042F2E] rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#042F2E]/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="csr-desig" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E]">Designation / Role <span className="text-slate-400 font-normal">(Optional)</span></label>
                      <input
                        type="text"
                        id="csr-desig"
                        placeholder="VP CSR / Sustainability Officer"
                        value={csrData.designation}
                        onChange={(e) => setCsrData({ ...csrData, designation: e.target.value })}
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-[#042F2E] rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#042F2E]/15 transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
                    <div className="space-y-2">
                      <label htmlFor="csr-email" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Corporate Email Address <span className="text-orange-500">*</span></label>
                      <input
                        type="email"
                        id="csr-email"
                        placeholder="csr@company.com"
                        value={csrData.email}
                        onChange={(e) => setCsrData({ ...csrData, email: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-[#042F2E] rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#042F2E]/15 transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="csr-phone" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Direct Phone / WhatsApp <span className="text-orange-500">*</span></label>
                      <input
                        type="tel"
                        id="csr-phone"
                        placeholder="+91 XXXXX XXXXX"
                        value={csrData.phone}
                        onChange={(e) => setCsrData({ ...csrData, phone: e.target.value })}
                        required
                        className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-[#042F2E] rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#042F2E]/15 transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 relative z-10">
                    <label htmlFor="csr-budget" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Estimated Annual CSR Budget Allocation <span className="text-orange-500">*</span></label>
                    <select
                      id="csr-budget"
                      value={csrData.budget}
                      onChange={(e) => setCsrData({ ...csrData, budget: e.target.value })}
                      required
                      className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-[#042F2E] rounded-2xl px-4.5 py-3.5 text-sm font-bold text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#042F2E]/15 transition-all shadow-sm"
                    >
                      <option value="">Select estimated budget allocation</option>
                      <option value="Under ₹10 Lakhs">Under ₹10 Lakhs (Targeted Field Camp / Pilot)</option>
                      <option value="₹10 Lakhs - ₹50 Lakhs">₹10 Lakhs - ₹50 Lakhs (District Health/Education Hub)</option>
                      <option value="₹50 Lakhs - ₹1 Crore">₹50 Lakhs - ₹1 Crore (Comprehensive Pillar Support)</option>
                      <option value="₹1 Crore - ₹5 Crores">₹1 Crore - ₹5 Crores (Multi-District Infrastructure)</option>
                      <option value="₹5 Crores+ (Multi-Year Mandate)">₹5 Crores+ (Multi-Year Schedule VII Mandate)</option>
                    </select>
                  </div>

                  <div className="space-y-3 relative z-10">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Preferred Schedule VII Intervention Pillars <span className="text-orange-500">*</span></label>
                    <div className="grid grid-cols-1 gap-3">
                      {csrPillarOptions.map((pillar) => {
                        const isChecked = csrData.csrPillars.includes(pillar);
                        return (
                          <label
                            key={pillar}
                            onClick={() => handleCsrPillarToggle(pillar)}
                            className={`flex items-center gap-3.5 p-4 rounded-2xl border cursor-pointer transition-all duration-200 text-sm ${
                              isChecked
                                ? 'bg-[#042F2E] border-[#042F2E] text-white shadow-lg font-bold -translate-y-0.5'
                                : 'bg-slate-50/70 hover:bg-white border-slate-200 text-slate-700 hover:border-slate-300 font-medium'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-lg flex items-center justify-center transition-all ${
                              isChecked ? 'bg-orange-500 text-white shadow-sm scale-110' : 'bg-white border border-slate-300'
                            }`}>
                              {isChecked && (
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                            <span className="leading-snug">{pillar}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 relative z-10">
                    <label htmlFor="csr-notes" className="text-xs font-extrabold uppercase tracking-wider text-[#042F2E] flex items-center gap-1.5">Project Requirements, Target Locations & Compliance Notes <span className="text-orange-500">*</span></label>
                    <textarea
                      id="csr-notes"
                      rows={4}
                      placeholder="Specify preferred districts/states, employee volunteering expectations, audit timelines, or statutory reporting requirements..."
                      value={csrData.notes}
                      onChange={(e) => setCsrData({ ...csrData, notes: e.target.value })}
                      required
                      className="w-full bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-[#042F2E] rounded-2xl px-4.5 py-3.5 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#042F2E]/15 transition-all shadow-sm resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading.csr}
                    className="w-full relative group overflow-hidden bg-gradient-to-r from-[#042F2E] via-teal-900 to-[#042F2E] text-white font-black py-4.5 px-6 rounded-2xl shadow-[0_12px_30px_rgba(4,47,46,0.35)] hover:shadow-[0_18px_40px_rgba(4,47,46,0.45)] transition-all duration-300 transform hover:-translate-y-0.5 text-base uppercase tracking-wider disabled:opacity-50 border border-teal-700/40"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {loading.csr ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-orange-400" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span>Submitting Mandate Proposal...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Section 135 CSR Proposal Inquiry</span>
                          <svg className="w-5 h-5 text-orange-400 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                          </svg>
                        </>
                      )}
                    </span>
                  </button>

                  {status && status.tab === 'csr' && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-4.5 rounded-2xl text-sm font-semibold flex items-center gap-3 relative z-10 ${
                        status.type === 'success'
                          ? 'bg-emerald-50 text-emerald-950 border border-emerald-200 shadow-sm'
                          : 'bg-rose-50 text-rose-950 border border-rose-200 shadow-sm'
                      }`}
                    >
                      <span>{status.message}</span>
                    </motion.div>
                  )}
                </form>
              </div>
            </motion.div>
          )}

          {/* ─── TAB 4: GENERAL ENQUIRY (merged Contact page) ─── */}
          {activeTab === 'contact' && (
            <motion.div
              key="contact-panel"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
            >
              {/* Left Column: Coordination Desk Details */}
              <div className="lg:col-span-5 space-y-8 bg-white p-8 sm:p-10 rounded-3xl border border-gray-200/80 shadow-md">
                <div className="space-y-3">
                  <span className="px-3.5 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-extrabold uppercase tracking-wider">
                    Get in Touch
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#042F2E] tracking-tight">
                    Let's Build a Better Future Together
                  </h3>
                  <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                    Our coordination team supports donors, volunteers, and institutional partners with prompt and clear communication. Reach the right desk directly below.
                  </p>
                </div>

                <div className="space-y-4 pt-4 border-t border-gray-100">
                  {contactCards.map((card) => (
                    <div key={card.title} className="flex items-start gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-100/80">
                      <span className="w-12 h-12 rounded-xl bg-orange-500 text-white flex items-center justify-center text-[11px] font-black tracking-wider uppercase flex-shrink-0 shadow-sm">
                        {card.icon}
                      </span>
                      <div className="min-w-0">
                        <h5 className="font-bold text-[#042F2E] text-sm sm:text-base">{card.title}</h5>
                        <p className="text-sm font-semibold text-orange-600 mt-0.5 break-words">{card.desc}</p>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">{card.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-5 rounded-2xl bg-sky-50/80 border border-sky-200/60 text-xs sm:text-sm text-sky-950 font-medium">
                  <strong>Response Time:</strong> General enquiries are answered within 2 working days. CSR and institutional proposals are routed to the compliance desk the same day.
                </div>
              </div>

              {/* Right Column: Contact Form */}
              <div className="lg:col-span-7">
                <ContactForm />
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="py-24 bg-gradient-to-b from-orange-50/40 via-white to-orange-50/40 border-t border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3.5 py-1.5 rounded-full inline-block">
                Common Queries
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E]">
                Frequently Asked Questions
              </h2>
              <div className="w-16 h-1 bg-orange-500 rounded-full mx-auto" />
            </div>
          </ScrollReveal>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <ScrollReveal key={index} delay={index + 1}>
                <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm hover:shadow-md transition-all">
                  <h4 className="text-lg sm:text-xl font-bold text-[#042F2E] flex items-start gap-3">
                    <span className="text-orange-500 font-black">Q.</span>
                    <span>{faq.q}</span>
                  </h4>
                  <p className="text-gray-600 mt-3 text-sm sm:text-base leading-relaxed pl-7">
                    {faq.a}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <NewsletterForm />
    </main>
  );
};

export default GetInvolved;
