import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ResponsiveImage from './ResponsiveImage';

const PartnerBanner = () => (
  <section className="partner-banner" aria-labelledby="partner-heading">
    <ResponsiveImage src="/partner-banner-background.png" alt="" className="partner-banner__image" sizes="(max-width: 767px) 1100px, 100vw" />
    <div className="partner-banner__content">
      <div className="partner-banner__eyebrow">
        <span aria-hidden="true" />
        Join the Movement
        <span aria-hidden="true" />
      </div>
      <h2 id="partner-heading" className="partner-banner__heading">
        Partner With Our
        <span>Grassroots Initiatives</span>
      </h2>
      <p className="partner-banner__description">
        Join us as a volunteer, community partner, or institutional collaborator
        to help develop healthcare, education, and livelihood initiatives across India.
      </p>
      <Link to="/get-involved" className="partner-banner__button group">
        Get Involved
        <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none" />
      </Link>
    </div>
  </section>
);

export default PartnerBanner;
