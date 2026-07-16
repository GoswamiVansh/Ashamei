import ScrollReveal from '../components/ScrollReveal';
import ContactForm from '../components/ContactForm';
import NewsletterForm from '../components/NewsletterForm';

const Contact = () => {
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
      a: 'We offer flexible remote volunteering opportunities across research, translation, curriculum development, digital marketing, and fundraising support. Visit our Get Involved page to apply.',
    },
  ];

  return (
    <main className="bg-white overflow-hidden">
      {/* Hero Banner */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Get in Touch
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Connect With <span className="text-orange-400">Our Team</span>
          </h1>
          <p className="text-teal-100/80 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Have a question about our programs, want to explore corporate partnerships, or need assistance? We are here to help.
          </p>
        </div>
      </section>

      {/* Contact Cards & Form Grid */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Contact Info Cards */}
          <div className="lg:col-span-5 space-y-8">
            <ScrollReveal>
              <h2 className="text-3xl font-black text-[#042F2E] tracking-tight">
                Let's Build a Better Future Together
              </h2>
              <p className="text-gray-600 mt-2 leading-relaxed text-sm sm:text-base">
                Our coordination team is dedicated to supporting donors, volunteers, and institutional partners with prompt and clear communication.
              </p>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              {contactCards.map((card, index) => (
                <ScrollReveal key={index} delay={index + 1}>
                  <div className="bg-gradient-to-b from-white to-orange-50/30 border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-orange-500 text-white flex items-center justify-center text-xs font-black tracking-wider uppercase flex-shrink-0 shadow-md shadow-orange-500/25">
                      {card.icon}
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-[#042F2E]">{card.title}</h4>
                      <p className="text-sm font-semibold text-orange-600 mt-0.5">{card.desc}</p>
                      <p className="text-xs text-gray-500 mt-1">{card.detail}</p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <ScrollReveal delay={2} className="lg:col-span-7">
            <ContactForm />
          </ScrollReveal>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="py-24 bg-gradient-to-b from-orange-50/40 via-white to-orange-50/40">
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

      {/* Newsletter */}
      <NewsletterForm />
    </main>
  );
};

export default Contact;
