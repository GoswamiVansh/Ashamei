import type { Program, TeamMember, Testimonial } from '../types';

export const programs: Program[] = [
  {
    id: '1',
    title: 'Health Sector',
    slug: 'health-sector',
    icon: '01',
    image: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=1200&q=80',
    category: 'Healthcare & Preventive Medicine',
    shortDescription: 'Operating mobile health units and diagnostic clinics in remote and low-income urban neighborhoods to ensure timely medical care.',
    fullDescription: 'To bridge chronic gaps in primary healthcare delivery, Ashamei Foundation establishes field clinics, mobile diagnostic vans, and subsidized medical check-up centers across rural and semi-urban communities.',
    activities: [
      'Operating free and subsidized primary health clinics, mobile diagnostic units, and pathology screening centers.',
      'Organizing structured medical check-up camps with essential medicines for elderly citizens and low-income families.',
      'Facilitating secondary hospital referrals and surgical support for critical patients requiring specialized care.',
      'Running community health awareness and preventive screening drives for maternal health and chronic illnesses.',
      'Establishing specialized palliative and geriatric support centers for senior citizens in underserved regions.'
    ],
    impact: []
  },
  {
    id: '2',
    title: 'Research, Development & Education',
    slug: 'research-development-education',
    icon: '02',
    image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80',
    category: 'Education & Applied Research',
    shortDescription: 'Supporting first-generation learners with tuition grants, learning hubs, and evidence-based field research on education equity.',
    fullDescription: 'Our educational initiatives combine direct academic assistance—through scholarships and rural learning centers—with field-level research to identify and dismantle barriers to school completion.',
    activities: [
      'Establishing community learning hubs equipped with textbooks, digital learning tools, and remedial tutoring.',
      'Disbursing annual tuition grants and educational supplies to first-generation school and college students.',
      'Undertaking applied social science research to assess learning outcomes and school dropout patterns.',
      'Organizing vocational bridge courses and foundational literacy training in remote rural villages.',
      'Publishing field studies and policy briefs on sustainable community development and public health trends.'
    ],
    impact: []
  },
  {
    id: '3',
    title: 'Livelihood & Social Empowerment',
    slug: 'livelihood-financial-inclusion',
    icon: '03',
    image: 'https://images.unsplash.com/photo-1607748862156-7c548e7e98f4?auto=format&fit=crop&w=1200&q=80',
    category: 'Livelihoods & Enterprise',
    shortDescription: 'Structuring women-led self-help groups (SHGs) and providing skill acquisition for sustainable, independent village micro-enterprises.',
    fullDescription: 'We foster grassroots economic resilience by providing targeted vocational training, equipment support, and structured mentorship to women-led cooperatives and rural artisans.',
    activities: [
      'Organizing and federating women self-help groups (SHGs) across rural blocks for collective economic activity.',
      'Conducting practical vocational training in tailoring, food processing, handicrafts, and sustainable agriculture.',
      'Providing seed grants and basic tools to help rural women launch home-based micro-enterprises.',
      'Mentoring local cooperatives on quality control, inventory management, and market linkage.',
      'Executing community empowerment programs aimed at financial literacy and household financial security.'
    ],
    impact: []
  },
  {
    id: '4',
    title: 'Corporate Social Responsibility (CSR)',
    slug: 'csr-activities',
    icon: '04',
    image: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&w=1200&q=80',
    category: 'Institutional CSR & Compliance',
    shortDescription: 'Executing audited, verifiable community programs compliant with Section 135 of the Companies Act and Schedule VII guidelines.',
    fullDescription: 'As a registered Section 8 non-profit with full 80G and 12A certifications, Ashamei Foundation partners with corporate entities to design and implement measurable social welfare initiatives.',
    activities: [
      'Implementing end-to-end CSR field projects in strict alignment with Schedule VII of the Companies Act, 2013.',
      'Providing corporate partners with independent project accounting, baseline surveys, and quarterly utilization certificates.',
      'Executing multi-year community infrastructure projects across healthcare, sanitation, and rural schooling.',
      'Conducting structured third-party social impact assessments and compliance audits for corporate oversight.',
      'Enabling employee volunteering and direct community engagement opportunities for partner organizations.'
    ],
    impact: []
  },
  {
    id: '5',
    title: 'Financial Assistance & Micro-Grants',
    slug: 'financial-assistance',
    icon: '05',
    image: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1200&q=80',
    category: 'Microfinance & Community Grants',
    shortDescription: 'Disbursing zero-interest educational advances, livelihood micro-loans, and emergency medical grants directly to beneficiaries.',
    fullDescription: 'To prevent low-income households from falling into predatory debt cycles during crises, we provide transparent, revolving financial assistance and direct program grants.',
    activities: [
      'Disbursing revolving micro-loans and livelihood support advances to verified women self-help group members.',
      'Providing zero-interest educational loans for higher secondary and vocational college tuition.',
      'Extending emergency medical financial assistance for critical surgeries and specialized hospital procedures.',
      'Supporting grassroots community trusts and partner institutions with monitored project execution grants.',
      'Tracking repayment and fund utilization through rigorous field audits and transparent beneficiary records.'
    ],
    impact: []
  }
];

export const teamMembers: TeamMember[] = [
  {
    name: 'Rajesh Kumar',
    role: 'Managing Director & Founder',
    bio: 'Oversees field operations, institutional governance, and statutory compliance across all five program pillars.',
    initials: 'RK',
    image: '/team/director-cutout.png',
    imageIsPlaceholder: true,
    linkedInUrl: 'https://www.linkedin.com/',
  },
  {
    name: 'Dr. Priya Sharma',
    role: 'Director of Health Programs',
    bio: 'Public health physician coordinating mobile diagnostic clinics and secondary hospital referral networks.',
    initials: 'PS',
    image: '/team/health-cutout.png',
    imageIsPlaceholder: true,
    linkedInUrl: 'https://www.linkedin.com/',
  },
  {
    name: 'Ankit Verma',
    role: 'Head of Applied Research & Education',
    bio: 'Leads curriculum design for rural learning hubs and manages empirical social impact research.',
    initials: 'AV',
    image: '/team/research-cutout.png',
    imageIsPlaceholder: true,
    linkedInUrl: 'https://www.linkedin.com/',
  },
  {
    name: 'Meera Patel',
    role: 'Director of Livelihoods & SHGs',
    bio: 'Specializes in rural cooperative federation and market linkage for women micro-entrepreneurs.',
    initials: 'MP',
    image: '/team/livelihoods-cutout.png',
    imageIsPlaceholder: true,
    linkedInUrl: 'https://www.linkedin.com/',
  },
  // Temporary sample members for the expanded team carousel.
  {
    name: 'Aarav Singh',
    role: 'Community Programs Manager',
    bio: 'Coordinates local field teams and community partnerships to bring essential services closer to families.',
    initials: 'AS',
    image: '/team/community-cutout.png',
    imageIsPlaceholder: true,
    linkedInUrl: 'https://www.linkedin.com/',
  },
  {
    name: 'Neha Joshi',
    role: 'Partnerships Lead',
    bio: 'Connects institutional partners and supporters with programs that create lasting community impact.',
    initials: 'NJ',
    image: '/team/partnerships-cutout.png',
    imageIsPlaceholder: true,
    linkedInUrl: 'https://www.linkedin.com/',
  },
  {
    name: 'Vikram Rao',
    role: 'Finance & Operations Lead',
    bio: 'Supports transparent financial planning and dependable day-to-day operations across our initiatives.',
    initials: 'VR',
    image: '/team/operations-cutout.png',
    imageIsPlaceholder: true,
    linkedInUrl: 'https://www.linkedin.com/',
  },
  {
    name: 'Kavita Nair',
    role: 'Volunteer Coordinator',
    bio: 'Helps volunteers turn their time and skills into meaningful support for the communities we serve.',
    initials: 'KN',
    image: '/team/volunteers-cutout.png',
    imageIsPlaceholder: true,
    linkedInUrl: 'https://www.linkedin.com/',
  }
];

export const testimonials: Testimonial[] = [];

export const impactStats: { icon: string; value: string; label: string }[] = [];
