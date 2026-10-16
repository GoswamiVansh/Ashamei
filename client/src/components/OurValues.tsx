import '../styles/our-values.css';
import { optimizedImages } from '../utils/optimizedImages';

const artwork = optimizedImages['/our-values-reference.png'].webp.at(-1)!.src;

const values = [
  { title: 'Compassion', description: 'We lead with empathy, ensuring every initiative centers the needs and dignity of the communities we serve.', x: 744, y: 293 },
  { title: 'Transparency', description: 'Full accountability in fund utilization, impact reporting, and organizational governance at every level.', x: 1081, y: 293 },
  { title: 'Sustainability', description: 'Building programs that create lasting change, not temporary fixes — empowering communities to thrive independently.', x: 1411, y: 293 },
  { title: 'Collaboration', description: 'Partnering with governments, corporates, NGOs, and communities to maximize collective impact.', x: 744, y: 608 },
  { title: 'Impact-Driven', description: 'Every program is designed with measurable outcomes, tracked through rigorous monitoring and evaluation.', x: 1081, y: 608 },
  { title: 'Inclusivity', description: 'Ensuring our programs reach the most marginalized — women, elderly, disabled, and economically weaker sections.', x: 1411, y: 608 },
];

export default function OurValues() {
  return (
    <section id="our-values" className="our-values" aria-labelledby="our-values-heading">
      <header className="our-values__header">
        <p className="our-values__eyebrow">Our Values</p>
        <h2 id="our-values-heading">What Drives Us <em>Every Day</em></h2>
        <p className="our-values__intro">
          Our work is guided by a strong set of values that shape our decisions,
          programs and partnerships, ensuring we create meaningful and lasting change.
        </p>
      </header>

      <div className="our-values__layout">
        <svg className="our-values__artwork" viewBox="0 0 620 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
          <image href={artwork} width="1672" height="941" />
        </svg>

        <ol className="our-values__grid">
          {values.map((value, index) => (
            <li key={value.title} className="our-values__item">
              <div className="our-values__visual" aria-hidden="true">
                <span className="our-values__number">{String(index + 1).padStart(2, '0')}</span>
                <svg className="our-values__thumbnail" viewBox="0 0 134 121" focusable="false">
                  <defs>
                    <clipPath id={`our-values-photo-${index}`}>
                      <path d="M2 57C2 25 14 2 39 2C57 1 64 13 86 18C112 21 130 26 131 48C133 68 114 79 99 92C82 107 67 119 47 119C16 120 1 96 2 57Z" />
                    </clipPath>
                  </defs>
                  <image href={artwork} x={-value.x} y={-value.y} width="1672" height="941" clipPath={`url(#our-values-photo-${index})`} />
                </svg>
              </div>
              <div className="our-values__copy">
                <h3>{value.title}</h3>
                <p>{value.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
