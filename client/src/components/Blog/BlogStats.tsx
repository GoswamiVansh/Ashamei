import { BookOpen, Users, MapPin, HeartHandshake } from "lucide-react";

interface BlogStatsProps {
  /** Live count from the API; falls back to the published figure while loading. */
  articleCount?: number;
}

const BlogStats = ({ articleCount }: BlogStatsProps) => {
  const stats = [
    {
      icon: <BookOpen size={20} />,
      value: articleCount && articleCount > 0 ? `${articleCount}+` : "250+",
      label: "Articles Published",
    },
    { icon: <Users size={20} />, value: "40+", label: "Contributors" },
    { icon: <MapPin size={20} />, value: "15", label: "States Covered" },
    { icon: <HeartHandshake size={20} />, value: "100K+", label: "Readers Impacted" },
  ];

  return (
    <section aria-label="Publishing statistics" className="relative overflow-hidden rounded-2xl bg-[#042F2E] text-white px-6 py-8 sm:px-10">
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" aria-hidden="true" />

      <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4 min-w-0">
            <span className="w-11 h-11 sm:w-12 sm:h-12 flex-shrink-0 inline-flex items-center justify-center rounded-xl bg-white/10 border border-white/15 text-orange-400">
              {stat.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-xl sm:text-2xl font-black leading-none">{stat.value}</span>
              <span className="block text-xs sm:text-sm text-teal-100/80 font-medium mt-1.5 leading-relaxed">{stat.label}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default BlogStats;
