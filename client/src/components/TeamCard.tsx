import type { TeamMember } from '../types';

interface TeamCardProps {
  member: TeamMember;
}

const TeamCard = ({ member }: TeamCardProps) => {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-md hover:shadow-xl transition-all p-6 text-center group flex flex-col items-center">
      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white font-black text-2xl flex items-center justify-center mb-4 shadow-md group-hover:scale-105 transition-transform">
        {member.initials}
      </div>
      <h4 className="text-xl font-bold text-[#042F2E]">{member.name}</h4>
      <p className="text-xs font-semibold text-orange-600 uppercase tracking-wider mt-1 mb-4">
        {member.role}
      </p>
      <p className="text-sm text-gray-600 leading-relaxed">
        {member.bio}
      </p>
    </div>
  );
};

export default TeamCard;
