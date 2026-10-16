import '../styles/foundation-story.css';
import ResponsiveImage from './ResponsiveImage';

const pillars = [
  'Health Sector',
  'Applied Research & Education',
  'Livelihoods & Enterprise',
  'Corporate Social Responsibility (CSR)',
  'Revolving Financial Assistance',
];

const FoundationStory = () => (
  <section id="our-foundation" className="foundation-story" aria-labelledby="foundation-heading">
    <div className="foundation-story__inner">
      <figure className="foundation-story__visual">
        <div className="foundation-story__photo">
          <ResponsiveImage
            src="https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&w=1200&q=80"
            alt="A group of people bringing their hands together in solidarity"
            width="1200"
            height="1000"
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1024px) 45vw, 100vw"
          />
        </div>
        <figcaption className="foundation-story__quote">
          <span className="foundation-story__quote-mark" aria-hidden="true">“</span>
          <blockquote>
            Building independent village institutions that thrive long after initial interventions end.
          </blockquote>
        </figcaption>
      </figure>

      <div className="foundation-story__content">
        <p className="foundation-story__eyebrow">Institutional Framework</p>
        <h2 id="foundation-heading">
          Structuring Sustainable <span>Grassroots Infrastructure</span>
        </h2>
        <p className="foundation-story__description">
          Ashamei Foundation was established with a singular objective: to eliminate structural barriers in healthcare access, primary education, and financial security across low-income districts.
        </p>
        <div className="foundation-story__pillars">
          <h3>Five pillars. One shared purpose.</h3>
          <ol>
            {pillars.map((pillar, index) => (
              <li key={pillar}>
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                {pillar}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  </section>
);

export default FoundationStory;
