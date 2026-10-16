import type { TeamMember } from '../types';
import ResponsiveImage from './ResponsiveImage';

interface TeamCardProps {
  member: TeamMember;
}

const TeamCard = ({ member }: TeamCardProps) => {
  const linkedInUrl = member.linkedInUrl || 'https://www.linkedin.com/';
  const linkedInLabel = 'View LinkedIn';
  return (
    <article className="team-card">
      <div className="team-card__portrait">
        {member.image ? (
          <ResponsiveImage
            src={member.image}
            sizes="(min-width: 1280px) 270px, (min-width: 640px) 40vw, 80vw"
            alt={member.imageIsPlaceholder ? 'AI-generated illustrative portrait, not a photograph of the team member' : member.name}
            width="1024"
            height="1024"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="team-card__initials" aria-hidden="true">{member.initials}</div>
        )}
      </div>
      <div className="team-card__content">
        <h3 className="team-card__name">{member.name}</h3>
        <p className="team-card__role">
          {member.role}
        </p>
        <p className="team-card__bio">
          {member.bio}
        </p>
        <a
          className="team-card__linkedin"
          href={linkedInUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${linkedInLabel}: ${member.name} (opens in a new tab)`}
        >
          <span className="team-card__linkedin-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor" width="17" height="17" focusable="false">
              <path d="M5.37 24H.4V7.98h4.97V24ZM2.88 5.79a2.88 2.88 0 1 1 0-5.76 2.88 2.88 0 0 1 0 5.76ZM24 24h-4.96v-7.8c0-1.86-.04-4.25-2.59-4.25-2.59 0-2.98 2.02-2.98 4.12V24H8.5V7.98h4.77v2.18h.07a5.23 5.23 0 0 1 4.71-2.59C23.08 7.57 24 10.89 24 15.2V24Z" />
            </svg>
          </span>
          <span>{linkedInLabel}</span>
          <svg className="team-card__linkedin-arrow" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="M7 17 17 7M7 7h10v10" />
          </svg>
        </a>
      </div>
    </article>
  );
};

export default TeamCard;
