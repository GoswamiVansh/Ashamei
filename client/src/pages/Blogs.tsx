import { useState } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import { Link } from 'react-router-dom';

const blogPosts = [
  {
    id: 1,
    slug: 'last-mile-healthcare-delivery-rural-india',
    title: 'Solving Last-Mile Healthcare Delivery in Underserved Blocks of Rural India',
    author: 'Dr. Anaya Rao, Field Medical Director',
    date: 'June 28, 2025',
    category: 'Healthcare',
    readTime: '6 min read',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80',
    excerpt: 'How our mobile diagnostic vans and community health workers bridge the gap between primary health centers and remote villages, screening over 80,000 residents annually.',
    tags: ['Primary Healthcare', 'Rural Diagnostics', 'Field Medicine'],
  },
  {
    id: 2,
    slug: 'empowering-women-shgs-revolving-micro-grants',
    title: 'Empowering Women Self-Help Groups Through Revolving Micro-Grants & Financial Literacy',
    author: 'Meera Sharma, Livelihood Program Lead',
    date: 'May 15, 2025',
    category: 'Livelihoods',
    readTime: '8 min read',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
    excerpt: 'A deep dive into our object-linked financial assistance framework that has helped 1,200+ rural women transition from daily wage labor to self-sustained artisan collectives.',
    tags: ['Microfinance', 'Women Empowerment', 'Rural Enterprise'],
  },
  {
    id: 3,
    slug: 'remedial-education-first-generation-learners',
    title: 'Digital Community Learning Hubs: A Lifeline for First-Generation School Learners',
    author: 'Rajat Verma, Head of Educational Initiatives',
    date: 'April 10, 2025',
    category: 'Education',
    readTime: '5 min read',
    image: 'https://images.unsplash.com/photo-1610500796385-3ffc1ae2f046?w=800&q=80',
    excerpt: 'Why local community mentors and digital access points reduce school dropout rates by 68% across tribal belts in Jharkhand and Odisha without requiring student relocation.',
    tags: ['Remedial Tutoring', 'Digital Literacy', 'Tribal Education'],
  },
  {
    id: 4,
    slug: 'section-135-csr-compliance-governance-best-practices',
    title: 'Section 135 CSR Compliance: Maximizing Social Return on Investment (SROI)',
    author: 'Vikramaditya Ghosh, Chief Governance Officer',
    date: 'March 22, 2025',
    category: 'CSR & Governance',
    readTime: '7 min read',
    image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&q=80',
    excerpt: 'Best practices for corporate partners to structure Schedule VII projects with transparent utilization certificates, independent third-party audits, and measurable social benchmarks.',
    tags: ['CSR Compliance', 'Schedule VII', 'Impact Auditing'],
  },
  {
    id: 5,
    slug: 'building-climate-resilient-village-infrastructure',
    title: 'Building Climate-Resilient Village Infrastructure: Our Clean Water & Sanitation Pilots',
    author: 'Arun K. Patel, Field Operations Coordinator',
    date: 'February 14, 2025',
    category: 'Sustainability',
    readTime: '6 min read',
    image: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?w=800&q=80',
    excerpt: 'Examining the community ownership model behind solar-powered village water filtration kiosks and decentralized waste management systems across arid districts.',
    tags: ['Clean Water', 'Sanitation', 'Solar Infrastructure'],
  },
  {
    id: 6,
    slug: 'volunteer-stories-three-months-on-ground-jharkhand',
    title: 'From Classroom to Field: Lessons from a 3-Month Summer Fellowship in Jharkhand',
    author: 'Priya Nair, Former Field Fellow',
    date: 'January 18, 2025',
    category: 'Field Stories',
    readTime: '4 min read',
    image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80',
    excerpt: 'A first-person account of living and volunteering at a rural diagnostic van unit, capturing the resilience and aspirations of rural Indian families.',
    tags: ['Fellowship', 'Volunteering', 'On-Ground Experience'],
  },
];

const categoryColors: Record<string, string> = {
  Healthcare: 'bg-red-50 text-red-700 border-red-200',
  Livelihoods: 'bg-green-50 text-green-700 border-green-200',
  Education: 'bg-blue-50 text-blue-700 border-blue-200',
  'CSR & Governance': 'bg-orange-50 text-orange-700 border-orange-200',
  Sustainability: 'bg-teal-50 text-teal-700 border-teal-200',
  'Field Stories': 'bg-purple-50 text-purple-700 border-purple-200',
};

const Blogs = () => {
  const [filter, setFilter] = useState('All');
  const categories = ['All', 'Healthcare', 'Education', 'Livelihoods', 'CSR & Governance', 'Sustainability', 'Field Stories'];

  const filtered = filter === 'All' ? blogPosts : blogPosts.filter((b) => b.category === filter);

  return (
    <main className="bg-white overflow-hidden">
      {/* Hero */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Field Insights & Perspectives
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Our <span className="text-orange-400">Blog & Stories</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            In-depth articles, research perspectives, case studies, and grassroots narratives written by our field directors, community organizers, and volunteers across India.
          </p>
        </div>
      </section>

      {/* Blog Grid with Category Filters */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-3 py-1.5 rounded-full">Field Dispatch</span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#042F2E] mt-3">Latest Articles & Case Studies</h2>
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((post, idx) => (
            <ScrollReveal key={post.id} delay={idx % 3 + 1}>
              <article className="bg-white border border-gray-200/80 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:border-orange-200 transition-all duration-300 group flex flex-col h-full">
                {/* Image Header */}
                <div className="relative h-56 overflow-hidden bg-gray-100">
                  <img
                    src={post.image}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full border shadow-sm ${categoryColors[post.category] || 'bg-white text-gray-700'}`}>
                      {post.category}
                    </span>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-400 font-medium mb-3">
                      <span>{post.date}</span>
                      <span>{post.readTime}</span>
                    </div>
                    <h3 className="text-lg font-black text-[#042F2E] group-hover:text-orange-600 transition-colors leading-snug mb-3">
                      {post.title}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-gray-100 space-y-3">
                    <div className="text-xs text-gray-500 font-medium">
                      By <span className="font-bold text-[#042F2E]">{post.author}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1">
                        {post.tags.slice(0, 2).map((tag, i) => (
                          <span key={i} className="text-[11px] bg-gray-50 text-gray-600 border border-gray-200 px-2 py-0.5 rounded-md font-medium">
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <span className="text-xs font-bold text-orange-600 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                        Read Article →
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Newsletter Subscription / Contribute CTA */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="bg-[#042F2E] rounded-3xl p-10 sm:p-14 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
            <div className="relative z-10 max-w-2xl mx-auto space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-400 bg-orange-500/15 border border-orange-500/30 px-4 py-1.5 rounded-full inline-block">
                Stay Informed
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white">Subscribe to Field Dispatches</h2>
              <p className="text-teal-100/80 text-base sm:text-lg leading-relaxed">
                Receive quarterly research dispatches, verified impact case studies, and grassroots reports directly in your inbox.
              </p>
              <div className="pt-2">
                <Link
                  to="/get-involved"
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg shadow-orange-500/25 transition-all hover:-translate-y-0.5"
                >
                  <span>Join Our Field Network</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </main>
  );
};

export default Blogs;
