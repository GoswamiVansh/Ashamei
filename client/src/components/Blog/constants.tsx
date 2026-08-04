import React from "react";
import { HeartPulse, BookOpen, HandCoins, Shield, Leaf, Users, FlaskConical, FileText } from "lucide-react";
import type { CategoryData, ImpactPillar } from "./types";

export const BRAND_COLORS = {
  primary: "#f97316", // orange-500
  secondary: "#0d9488", // teal-600
  environmental: "#10B981",
  social: "#f97316", // orange-500
  governance: "#8B5CF6",
  general: "#6B7280",
  success: "#10B981",
  error: "#EF4444",
  warning: "#F59E0B",
  info: "#3B82F6",
};

export const CATEGORIES: (CategoryData & { icon: React.ReactNode })[] = [
  {
    id: "healthcare",
    name: "Healthcare",
    icon: <HeartPulse size={18} />,
    description: "Rural health & diagnostics",
    color: "#EF4444",
  },
  {
    id: "education",
    name: "Education",
    icon: <BookOpen size={18} />,
    description: "Learning & digital literacy",
    color: "#3B82F6",
  },
  {
    id: "livelihoods",
    name: "Livelihoods",
    icon: <HandCoins size={18} />,
    description: "Micro-grants & skills",
    color: "#10B981",
  },
  {
    id: "csr",
    name: "CSR & Governance",
    icon: <Shield size={18} />,
    description: "Schedule VII & compliance",
    color: "#F97316",
  },
  {
    id: "sustainability",
    name: "Sustainability",
    icon: <Leaf size={18} />,
    description: "Climate action & infrastructure",
    color: "#0D9488",
  },
  {
    id: "field-stories",
    name: "Field Stories",
    icon: <Users size={18} />,
    description: "On-ground narratives",
    color: "#8B5CF6",
  },
  {
    id: "research",
    name: "Research",
    icon: <FlaskConical size={18} />,
    description: "Studies & baseline data",
    color: "#6366F1",
  },
  {
    id: "case-studies",
    name: "Case Studies",
    icon: <FileText size={18} />,
    description: "Programme deep-dives",
    color: "#0EA5E9",
  },
];

/** Quick-pick chips shown under the hero search field. */
export const POPULAR_SEARCHES = [
  "Healthcare",
  "Education",
  "Sustainability",
  "Livelihoods",
  "CSR & Governance",
];

/** Fallback banner imagery — mirrors DEFAULT_BANNER on the server. */
export const DEFAULT_BLOG_BANNER = {
  backgroundImage:
    "https://images.unsplash.com/photo-1497486751825-1233686d5d80?auto=format&fit=crop&w=1600&q=80",
  mainImage:
    "https://images.unsplash.com/photo-1594708767771-a7502209ff51?auto=format&fit=crop&w=900&h=1200&q=80",
  sideImageOne:
    "https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=700&q=80",
  sideImageTwo:
    "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=700&q=80",
};

export type BlogBanner = typeof DEFAULT_BLOG_BANNER;

export const IMPACT_PILLARS: { id: string; name: ImpactPillar; color: string; icon: React.ReactNode }[] = [
  {
    id: "environmental",
    name: "Environmental",
    color: BRAND_COLORS.environmental,
    icon: <Leaf size={16} />,
  },
  {
    id: "social",
    name: "Social",
    color: BRAND_COLORS.social,
    icon: <Users size={16} />,
  },
  {
    id: "governance",
    name: "Governance",
    color: BRAND_COLORS.governance,
    icon: <Shield size={16} />,
  },
];

export const getPillarColor = (pillar: string): string => {
  switch (pillar) {
    case "Environmental":
      return BRAND_COLORS.environmental;
    case "Social":
      return BRAND_COLORS.social;
    case "Governance":
      return BRAND_COLORS.governance;
    default:
      return BRAND_COLORS.general;
  }
};
