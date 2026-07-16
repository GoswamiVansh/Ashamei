import { Router, Request, Response } from 'express';

const router = Router();

// Static programs data from Ashamei Foundation document
const programsData = [
  {
    id: '1',
    title: 'Health Sector',
    slug: 'health-sector',
    icon: '🏥',
    shortDescription: 'Promoting access to affordable, preventive, and curative healthcare services for marginalized communities.',
    fullDescription: 'To promote access to affordable, preventive, and curative healthcare services, particularly for marginalized and vulnerable communities.',
    activities: [
      'Establishing, maintaining, supporting, and operating hospitals, clinics, diagnostic centers, mobile health units, and other healthcare facilities on a charitable basis.',
      'Providing free or subsidized medical treatment, medicines, diagnostics, and surgical support to economically weaker sections of society.',
      'Organizing medical camps, health awareness programs, preventive healthcare initiatives, vaccination drives, and screening programs in urban, rural, and remote areas.',
      'Providing financial and medical assistance for treatment through healthcare centers operated by the Company or through referrals to other institutions.',
      'Conducting healthcare education, training, and skill development programs for doctors, nurses, paramedical staff, and healthcare workers.',
      'Organizing seminars, conferences, workshops, and knowledge-sharing forums to promote advancements and best practices in healthcare.',
      'Establishing and managing specialized care centers for the elderly, children, persons with disabilities, and other vulnerable groups.'
    ],
    impact: [
      { metric: 'Healthcare Facilities', value: '50+' },
      { metric: 'Medical Camps', value: '200+' },
      { metric: 'Lives Impacted', value: '100K+' }
    ]
  },
  {
    id: '2',
    title: 'Research, Development & Education',
    slug: 'research-development-education',
    icon: '🎓',
    shortDescription: 'Promoting education, research, innovation, and capacity building for social welfare and sustainable development.',
    fullDescription: 'To promote education, research, innovation, and capacity building for social welfare and sustainable development.',
    activities: [
      'Undertaking research and development in the fields of sustainability, environment, healthcare, education, social sciences, and allied areas.',
      'Conducting applied research and developing practical, scalable, and socially beneficial solutions to address societal challenges.',
      'Developing, testing, and disseminating sustainable technologies, tools, and methodologies for public benefit.',
      'Establishing, supporting, and managing schools, colleges, training centers, learning hubs, and other educational institutions on a charitable basis.',
      'Providing scholarships, fellowships, internships, vocational education, and skill-based training to students, youth, and disadvantaged groups.',
      'Undertaking community-based educational programs and setting up learning centers in remote and underserved areas.',
      'Organizing conferences, workshops, symposiums, and publishing research papers, reports, policy briefs, and educational materials.',
      'Conducting policy research and advocacy initiatives to promote sustainable development and social welfare.'
    ],
    impact: [
      { metric: 'Scholarships Awarded', value: '5K+' },
      { metric: 'Research Projects', value: '75+' },
      { metric: 'Learning Centers', value: '30+' }
    ]
  },
  {
    id: '3',
    title: 'Livelihood, Financial Inclusion & Social Empowerment',
    slug: 'livelihood-financial-inclusion',
    icon: '💼',
    shortDescription: 'Promoting livelihood generation, entrepreneurship, and economic empowerment among disadvantaged communities.',
    fullDescription: 'To promote livelihood generation, entrepreneurship, and economic empowerment among disadvantaged and low-income communities.',
    activities: [
      'Providing non-profit livelihood assistance, grants, or support funds to promote self-employment, micro-enterprises, and income-generating activities.',
      'Conducting financial literacy, entrepreneurship development, and business skill training programs.',
      'Supporting women-led enterprises, self-help groups, and community-based organizations.',
      'Supporting rural and semi-urban enterprises through mentoring, capacity building, and access to resources.',
      'Implementing poverty alleviation, economic empowerment, and inclusive growth programs.'
    ],
    impact: [
      { metric: 'Entrepreneurs Supported', value: '2K+' },
      { metric: 'SHGs Formed', value: '500+' },
      { metric: 'Livelihoods Created', value: '10K+' }
    ]
  },
  {
    id: '4',
    title: 'Corporate Social Responsibility (CSR)',
    slug: 'csr-activities',
    icon: '🤝',
    shortDescription: 'Implementing CSR projects in accordance with the Companies Act, 2013 with full compliance and transparency.',
    fullDescription: 'The Company shall undertake and implement Corporate Social Responsibility (CSR) projects in accordance with Section 135 of the Companies Act, 2013, the Companies (CSR Policy) Rules, 2014, and Schedule VII of the Companies Act, 2013.',
    activities: [
      'Undertaking and implementing Corporate Social Responsibility (CSR) projects in accordance with Section 135 of the Companies Act, 2013, the Companies (CSR Policy) Rules, 2014, and Schedule VII of the Companies Act, 2013, as amended from time to time.',
      'Receiving CSR funds, grants, and contributions from companies, government bodies, institutions, and other permissible donors for implementing CSR-approved projects.',
      'Utilizing CSR funds strictly for approved CSR activities, ensuring no misapplication inconsistent with the objects of the Company.',
      'Maintaining separate records, project-wise accounts, utilization certificates, and impact assessment reports, wherever applicable, in compliance with CSR laws.',
      'Ensuring full compliance with reporting, disclosure, and audit requirements prescribed under applicable CSR regulations.'
    ],
    impact: [
      { metric: 'CSR Partners', value: '100+' },
      { metric: 'Projects Delivered', value: '250+' },
      { metric: 'Communities Reached', value: '500+' }
    ]
  },
  {
    id: '5',
    title: 'Financial Assistance',
    slug: 'financial-assistance',
    icon: '💰',
    shortDescription: 'Providing short-term loans, microfinance, and financial support to aligned entities and implementing partners.',
    fullDescription: 'To provide short-term loans, advances, or financial assistance to aligned entities, implementing partners, or institutions engaged in activities consistent with the objects of the Company, subject to proper documentation, monitoring, and safeguards.',
    activities: [
      'Providing short-term loans, advances, or financial assistance to aligned entities, implementing partners, or institutions engaged in activities consistent with the objects of the Company.',
      'Microfinance and livelihood support to beneficiaries and economically weaker sections.',
      'Educational loans or financial assistance to students and learners.',
      'Financial support to self-help groups (SHGs), women-led enterprises, and social enterprises.',
      'Livelihood and entrepreneurship support initiatives.',
      'Providing advances or funding support for program execution to implementing partners, NGOs, trusts, institutions, and CSR project partners, subject to appropriate agreements, utilization tracking, and reporting.'
    ],
    impact: [
      { metric: 'Loans Disbursed', value: '₹50Cr+' },
      { metric: 'Beneficiaries', value: '15K+' },
      { metric: 'SHGs Supported', value: '300+' }
    ]
  }
];

// GET /api/programs - Get all programs
router.get('/', (_req: Request, res: Response): void => {
  res.json({
    success: true,
    data: programsData.map(p => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      icon: p.icon,
      shortDescription: p.shortDescription,
      impact: p.impact
    }))
  });
});

// GET /api/programs/:slug - Get program details
router.get('/:slug', (req: Request, res: Response): void => {
  const program = programsData.find(p => p.slug === req.params.slug);
  if (!program) {
    res.status(404).json({ success: false, error: 'Program not found' });
    return;
  }
  res.json({ success: true, data: program });
});

export default router;
