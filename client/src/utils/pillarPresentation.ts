import {
  Ambulance, BookOpen, ClipboardCheck, FileCheck2, GraduationCap, HandCoins,
  Handshake, HeartHandshake, HeartPulse, Hospital, Landmark, Laptop,
  Leaf, Microscope, Network, Scissors, ShieldCheck, Sprout, Stethoscope,
  Store, Users, Wallet, type LucideIcon,
} from 'lucide-react';

interface PillarPresentation {
  banner: string;
  bannerAlt: string;
  heading: string;
  accent: string;
  features: { label: string; icon: LucideIcon }[];
  activities: { title: string; icon: LucideIcon }[];
}

export const pillarPresentation: Record<string, PillarPresentation> = {
  'health-sector': {
    banner: 'health',
    bannerAlt: 'Illustration of an Indian clinician examining a schoolgirl in a village community',
    heading: 'Healthcare that', accent: 'reaches every community',
    features: [
      { label: 'Mobile health outreach', icon: Ambulance },
      { label: 'Preventive care', icon: ShieldCheck },
      { label: 'Community-led delivery', icon: Users },
    ],
    activities: [
      { title: 'Primary care & mobile clinics', icon: Stethoscope },
      { title: 'Medical check-up camps', icon: ClipboardCheck },
      { title: 'Specialist care & referrals', icon: Network },
      { title: 'Maternal & preventive health', icon: HeartPulse },
      { title: 'Geriatric & palliative support', icon: HeartHandshake },
    ],
  },
  'research-development-education': {
    banner: 'education',
    bannerAlt: 'Illustration of an Indian teacher helping children learn in a village classroom',
    heading: 'Learning that', accent: 'opens new possibilities',
    features: [
      { label: 'Accessible learning', icon: BookOpen },
      { label: 'Education support', icon: GraduationCap },
      { label: 'Evidence-led action', icon: Microscope },
    ],
    activities: [
      { title: 'Community learning hubs', icon: Laptop },
      { title: 'Scholarships & learning supplies', icon: GraduationCap },
      { title: 'Research that informs action', icon: Microscope },
      { title: 'Literacy & vocational pathways', icon: BookOpen },
      { title: 'Field studies & shared knowledge', icon: FileCheck2 },
    ],
  },
  'livelihood-financial-inclusion': {
    banner: 'livelihoods',
    bannerAlt: 'Illustration of Indian women working together in a village tailoring cooperative',
    heading: 'Livelihoods that', accent: 'build lasting independence',
    features: [
      { label: 'Practical skills', icon: Scissors },
      { label: 'Women-led enterprise', icon: Users },
      { label: 'Stronger local markets', icon: Store },
    ],
    activities: [
      { title: 'Women-led self-help groups', icon: Users },
      { title: 'Skills for sustainable work', icon: Scissors },
      { title: 'Tools to start an enterprise', icon: Sprout },
      { title: 'Cooperative & market support', icon: Store },
      { title: 'Financial literacy & confidence', icon: Wallet },
    ],
  },
  'csr-activities': {
    banner: 'csr',
    bannerAlt: 'Illustration of Indian volunteers and village residents planting a tree beside a community center',
    heading: 'Partnerships that', accent: 'turn intent into impact',
    features: [
      { label: 'Community priorities', icon: Users },
      { label: 'Accountable delivery', icon: ShieldCheck },
      { label: 'Lasting local impact', icon: Leaf },
    ],
    activities: [
      { title: 'Community project delivery', icon: Landmark },
      { title: 'Transparent project reporting', icon: FileCheck2 },
      { title: 'Infrastructure built to last', icon: Hospital },
      { title: 'Independent impact assessment', icon: ClipboardCheck },
      { title: 'Employee & community volunteering', icon: Handshake },
    ],
  },
  'financial-assistance': {
    banner: 'financial-assistance',
    bannerAlt: 'Illustration of an Indian community facilitator reviewing a ledger with women from a self-help group',
    heading: 'Financial support that', accent: 'helps families move forward',
    features: [
      { label: 'Fair access to finance', icon: HandCoins },
      { label: 'Support when it matters', icon: HeartHandshake },
      { label: 'Transparent stewardship', icon: ShieldCheck },
    ],
    activities: [
      { title: 'Revolving livelihood support', icon: HandCoins },
      { title: 'Education without interruption', icon: GraduationCap },
      { title: 'Emergency medical assistance', icon: HeartPulse },
      { title: 'Grants for community initiatives', icon: Handshake },
      { title: 'Responsible fund management', icon: ClipboardCheck },
    ],
  },
};
