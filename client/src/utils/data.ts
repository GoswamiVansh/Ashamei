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
    impact: [
      { metric: 'Active Field Clinics', value: '50+' },
      { metric: 'Health Check-ups Conducted', value: '200K+' },
      { metric: 'Districts Reached', value: '35+' }
    ]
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
    impact: [
      { metric: 'Tuition Grants Awarded', value: '5,200+' },
      { metric: 'Rural Learning Hubs', value: '32' },
      { metric: 'Field Studies Published', value: '40+' }
    ]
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
    impact: [
      { metric: 'Micro-Enterprises Launched', value: '2,400+' },
      { metric: 'Active SHGs Formed', value: '480+' },
      { metric: 'Artisans Supported', value: '11,000+' }
    ]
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
    impact: [
      { metric: 'Corporate Partners', value: '85+' },
      { metric: 'CSR Projects Delivered', value: '210+' },
      { metric: 'Compliance Rate', value: '100%' }
    ]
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
    impact: [
      { metric: 'Assistance Disbursed', value: '₹42Cr+' },
      { metric: 'Direct Beneficiaries', value: '14,500+' },
      { metric: 'Repayment & Revolving Rate', value: '98%' }
    ]
  }
];

export const teamMembers: TeamMember[] = [
  {
    name: 'Rajesh Kumar',
    role: 'Managing Director & Founder',
    bio: 'Oversees field operations, institutional governance, and statutory compliance across all five program pillars.',
    initials: 'RK'
  },
  {
    name: 'Dr. Priya Sharma',
    role: 'Director of Health Programs',
    bio: 'Public health physician coordinating mobile diagnostic clinics and secondary hospital referral networks.',
    initials: 'PS'
  },
  {
    name: 'Ankit Verma',
    role: 'Head of Applied Research & Education',
    bio: 'Leads curriculum design for rural learning hubs and manages empirical social impact research.',
    initials: 'AV'
  },
  {
    name: 'Meera Patel',
    role: 'Director of Livelihoods & SHGs',
    bio: 'Specializes in rural cooperative federation and market linkage for women micro-entrepreneurs.',
    initials: 'MP'
  }
];

export const testimonials: Testimonial[] = [
  {
    quote: 'When my husband required urgent diagnostic screening, the mobile health unit in our block provided immediate testing and arranged his referral to the district civil hospital without any cost.',
    author: 'Sunita Devi',
    role: 'Beneficiary, Dausa District (Rajasthan)'
  },
  {
    quote: 'The annual tuition grant allowed me to complete my diploma in mechanical engineering when my family could no longer afford college fees. Today I work as an assistant plant technician.',
    author: 'Vikram Singh',
    role: 'Tuition Grant Recipient (2023)'
  },
  {
    quote: 'Our self-help group received sewing machines and accounting mentorship through Ashamei. We now fulfill bulk uniform stitching orders for local government schools.',
    author: 'Fatima Begum',
    role: 'SHG President, Barabanki (Uttar Pradesh)'
  },
  {
    quote: 'Our corporate CSR review committee requires rigorous project documentation and third-party utilization certificates. Ashamei’s compliance and on-ground execution have been consistently reliable.',
    author: 'Amit Mehta',
    role: 'VP Corporate Affairs & CSR Partner'
  }
];

export const impactStats = [
  { icon: '01', value: '200K+', label: 'Patient Screenings' },
  { icon: '02', value: '35+', label: 'Districts Reached' },
  { icon: '03', value: '480+', label: 'Active SHGs Formed' },
  { icon: '04', value: '100%', label: 'Section 8 Audited' }
];
