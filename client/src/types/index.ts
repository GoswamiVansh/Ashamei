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
  image?: string;
  imageIsPlaceholder?: boolean;
  linkedInUrl?: string;
}

export interface Testimonial {
  quote: string;
  author: string;
  role: string;
}

/* ── Donation System Types ─────────────────────────────────────────────── */

export type DonationStatus = 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded';
export type DonationFrequency = 'one-time' | 'monthly' | 'quarterly' | 'annually';
export type RecurringStatus = 'active' | 'paused' | 'cancelled' | 'expired';

export interface Donation {
  _id: string;
  userId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  pan?: string;
  amount: number;
  currency: string;
  frequency: DonationFrequency;
  program?: string;
  message?: string;
  status: DonationStatus;
  paymentMethod?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  recurringDonationId?: string;
  completedAt?: string;
  createdAt: string;
}

export interface DonationSummary {
  totalDonated: number;
  donationCount: number;
  completedCount: number;
  allDonationsCount: number;
  activeRecurring: number;
  recurringCommitment: number;
  initiativeBreakdown: {
    _id: string;
    totalAmount: number;
    count: number;
  }[];
}

export interface RecurringDonation {
  _id: string;
  userId: string;
  program?: string;
  amount: number;
  currency: string;
  frequency: 'monthly' | 'quarterly' | 'annually';
  status: RecurringStatus;
  providerSubscriptionId?: string;
  paymentMethodSummary?: string;
  startDate: string;
  nextPaymentDate?: string;
  endDate?: string;
  createdAt: string;
  payments?: {
    _id: string;
    amount: number;
    status: DonationStatus;
    createdAt: string;
    completedAt?: string;
  }[];
}

export interface PaymentTransaction {
  _id: string;
  donationId: string;
  userId: string;
  provider: string;
  providerTransactionId?: string;
  amount: number;
  currency: string;
  status: 'initiated' | 'successful' | 'failed' | 'refunded';
  paymentMethod?: string;
  refundId?: string;
  refundAmount?: number;
  createdAt: string;
}

export interface DonationReceipt {
  _id: string;
  donationId: string;
  userId: string;
  receiptNumber: string;
  issueDate: string;
  documentUrl?: string;
  status: 'generated' | 'sent' | 'void';
}

export interface DonationDetail {
  donation: Donation;
  transaction?: PaymentTransaction;
  receipt?: DonationReceipt;
  recurringDonation?: RecurringDonation;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/* ── Admin Donation Analytics Types ──────────────────────────────────── */

export interface DonationAnalytics {
  summary: {
    totalDonations: number;
    completedDonations: number;
    pendingDonations: number;
    failedDonations: number;
    totalAmount: number;
    allAmount: number;
    activeRecurring: number;
  };
  categoryBreakdown: { _id: string; totalAmount: number; count: number }[];
  monthlyTrend: { _id: { year: number; month: number }; totalAmount: number; count: number }[];
  frequencyBreakdown: { _id: string; totalAmount: number; count: number }[];
  statusBreakdown: { _id: string; count: number; totalAmount: number }[];
  recentDonations: Donation[];
}
