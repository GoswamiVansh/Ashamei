import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ScrollReveal from '../components/ScrollReveal';
import ResponsiveImage from '../components/ResponsiveImage';
import FieldPhotoGallery from '../components/FieldPhotoGallery';
import { programs } from '../utils/data';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE } from '../utils/config';
import { DEFAULT_PILLAR_GALLERY, type GalleryPhoto } from '../utils/pillarGallery';
import { ArrowLeft, ArrowRight, Leaf } from 'lucide-react';
import { pillarPresentation } from '../utils/pillarPresentation';
import '../styles/pillar-detail.css';

const ProgramDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const program = programs.find((p) => p.slug === slug);

  useEffect(() => {
    if (!program) {
      navigate('/programs');
    } else {
      window.scrollTo(0, 0);
    }
  }, [program, navigate]);

  // Each pillar's photos are managed in the admin panel. Render nothing until
  // they arrive so a customised gallery never flashes the defaults first.
  const [galleryImages, setGalleryImages] = useState<GalleryPhoto[] | null>(null);
  useEffect(() => {
    if (!slug) return;
    let active = true;
    setGalleryImages(null);
    apiFetch(`${API_BASE}/pillar-galleries/${encodeURIComponent(slug)}`)
      .then(res => res.ok ? res.json() : Promise.reject(new Error('Gallery unavailable')))
      .then(json => {
        if (active) setGalleryImages(json?.data?.customized && Array.isArray(json.data.images) ? json.data.images : DEFAULT_PILLAR_GALLERY);
      })
      .catch(() => { if (active) setGalleryImages(DEFAULT_PILLAR_GALLERY); });
    return () => { active = false; };
  }, [slug]);

  if (!program) {
    return null;
  }
  const presentation = pillarPresentation[program.slug];
  const banner = `/pillar-banners/${presentation.banner}`;

  return (
    <main className="pillar-detail overflow-hidden min-h-screen">
      {/* Hero Banner with Image */}
      <section className="pillar-hero" aria-labelledby="pillar-title">
        <ResponsiveImage src={`${banner}-1600.webp`} srcSet={[640, 960, 1600, 2048].map(width => `${banner}-${width}.webp ${width}w`).join(', ')} alt={presentation.bannerAlt} loading="eager" fetchPriority="high" sizes="100vw" width={2048} height={686} className="pillar-hero-image" />
        <div className="pillar-detail-container">
          <div className="pillar-hero-copy">
            <span className="pillar-hero-category">
              {program.category}
            </span>
            <h1 id="pillar-title">
              {program.title}
            </h1>
            <p className="pillar-hero-description">
              {program.shortDescription}
            </p>
            <span className="pillar-hero-rule" aria-hidden="true" />
          </div>
        </div>
      </section>

      <div className="pillar-detail-container pillar-back-row">
        <Link to="/programs" className="pillar-back-link"><ArrowLeft size={15} aria-hidden="true" />Back to All Pillars</Link>
      </div>

      {/* Main Content Area */}
      <div className="pillar-detail-container relative pb-20">

        {/* Pillar Information */}
        <ScrollReveal>
          <article className="pillar-approach" aria-labelledby="pillar-approach-heading">
            <div className="pillar-approach-intro">
              <p className="pillar-approach-eyebrow">Our approach</p>
              <h2 id="pillar-approach-heading">{presentation.heading}{' '}<span>{presentation.accent}</span></h2>
              <p className="pillar-approach-summary">{program.fullDescription}</p>
              <ul className="pillar-feature-list" aria-label="Our focus areas">
                {presentation.features.map(({ label, icon: Icon }) => (
                  <li key={label}><span className="pillar-feature-icon"><Icon size={28} strokeWidth={1.6} aria-hidden="true" /></span><span>{label}</span></li>
                ))}
              </ul>
              <Link to="/get-involved" className="pillar-volunteer-link"><span>Volunteer for {program.title}</span><ArrowRight size={21} aria-hidden="true" /></Link>
            </div>
            <section className="pillar-methods" aria-labelledby="pillar-methods-heading">
              <Leaf className="pillar-approach-leaf" strokeWidth={.6} aria-hidden="true" />
              <h3 id="pillar-methods-heading">Key Activities &amp; Field Methodologies</h3>
              <ul className="pillar-methods-list">
                {program.activities.map((activity, index) => {
                  const method = presentation.activities[index];
                  const Icon = method.icon;
                  return <li className="pillar-method" key={activity}>
                    <span className="pillar-method-icon"><Icon size={27} strokeWidth={1.6} aria-hidden="true" /></span>
                    <div><h4>{method.title}</h4><p>{activity}</p></div>
                  </li>;
                })}
              </ul>
            </section>
          </article>
        </ScrollReveal>

        {galleryImages && galleryImages.length > 0 && (
          <ScrollReveal>
            <FieldPhotoGallery key={program.slug} images={galleryImages} />
          </ScrollReveal>
        )}
      </div>

      {/* Bottom CTA Banner */}
      <section className="mt-12 py-16 bg-[#042F2E] text-white text-center border-t border-teal-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
            Institutional CSR & <span className="text-orange-400">Compliance Desk</span>
          </h2>
          <p className="text-teal-100/90 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Ashamei Foundation maintains strict compliance with Section 135 of the Companies Act, providing corporate partners with customized project architecture, third-party social audits, and timely utilization certificates.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <Link
              to="/get-involved"
              className="bg-gradient-to-r from-orange-400 to-amber-400 hover:from-orange-500 hover:to-amber-500 text-[#042F2E] font-bold px-8 py-4 rounded-xl shadow-xl shadow-orange-500/30 transition-all text-sm sm:text-base"
            >
              Get Involved
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default ProgramDetail;
