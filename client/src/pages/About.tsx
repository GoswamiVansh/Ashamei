import { lazy } from 'react';
import FoundationStory from '../components/FoundationStory';
import DeferredSection from '../components/DeferredSection';
import OurValues from '../components/OurValues';
import ResponsiveImage from '../components/ResponsiveImage';
import { teamMembers } from '../utils/data';
import '../styles/our-team.css';
import '../styles/about-hero.css';

const TeamCarousel = lazy(() => import('../components/TeamCarousel'));

const About = () => {
  return (
    <main className="bg-white overflow-hidden">
      <section id="mission" className="about-hero scroll-mt-28" aria-labelledby="about-mission-heading">
        <ResponsiveImage
          className="about-hero__image"
          src="/about/mission-hero-1600.webp"
          srcSet={[640, 960, 1600, 2048].map(width => `/about/mission-hero-${width}.webp ${width}w`).join(', ')}
          sizes="(max-width: 767px) 180vw, 100vw"
          alt=""
          width={2048}
          height={683}
          loading="eager"
          fetchPriority="high"
        />
        <div className="about-hero__inner">
          <div className="about-hero__copy">
          <span className="about-hero__eyebrow">
            Institutional Background
          </span>
          <h1 id="about-mission-heading">
            Our Foundation &amp; <span>Mission</span>
          </h1>
          <p>
            Incorporated under Section 8 of the Companies Act, 2013, Ashamei Foundation builds permanent healthcare, research, and livelihood infrastructure across India.
          </p>
          <span className="about-hero__rule" aria-hidden="true" />
          </div>
        </div>
      </section>

      <FoundationStory />

      <OurValues />

      {/* Leadership Team */}
      <section id="our-team" className="our-team" aria-labelledby="our-team-heading">
        <div className="our-team__inner">
          <header className="our-team__header">
            <div>
              <h2 id="our-team-heading">Meet Our <span>Team</span></h2>
            </div>
            <p className="our-team__intro">
              People bringing care, knowledge, and opportunity to the communities we serve.
            </p>
          </header>

          <div className="our-team__carousel-space">
            <DeferredSection><TeamCarousel members={teamMembers} /></DeferredSection>
          </div>
        </div>
      </section>
    </main>
  );
};

export default About;
