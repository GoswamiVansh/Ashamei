export interface Program {
  id: string;
  title: string;
  slug: string;
  icon: string;
  image: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  activities: string[];
  impact: ImpactMetric[];
}

export interface ImpactMetric {
  metric: string;
  value: string;
}

export interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface DonationFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  amount: number;
  frequency: 'one-time' | 'monthly' | 'quarterly' | 'annually';
  program: string;
  message: string;
}

export interface VolunteerFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  interests: string[];
  experience: string;
  availability: string;
  message: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  initials: string;
}

export interface Testimonial {
  quote: string;
  author: string;
  role: string;
}
