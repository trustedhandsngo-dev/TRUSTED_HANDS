/**
 * DEMONSTRATION CONTENT ONLY. Names, places, figures and events below are invented so the website
 * can be reviewed before real material exists. Every record created from this file is marked
 * isSample and can be removed with `npm run seed -- --remove`.
 */
export const ORGANIZATION = {
  name: 'Sample Seva Foundation',
  websiteName: 'Sample Seva Foundation',
  tagline: 'Demonstration website for a community organisation',
  description: 'A sample non-profit profile used to demonstrate this platform. Replace every detail before publishing.',
  introduction: 'This is demonstration text. It describes an imagined organisation that works with local communities on education, health, the environment and animal welfare, so that you can see how your own introduction will look.',
  history: 'Sample history. Describe when your organisation began, who started it and how the work has grown. Do not publish this placeholder as fact.',
  mission: 'Sample mission: to help communities meet everyday needs with dignity, through steady and accountable work.',
  vision: 'Sample vision: neighbourhoods where every child learns, every family can reach care and nature is looked after.',
  values: [
    { title: 'Dignity', description: 'People are partners in the work, never props.' },
    { title: 'Openness', description: 'We show how money is received, checked and recorded.' },
    { title: 'Care for nature', description: 'Programmes should leave land, water and animals better off.' },
  ],
  objectives: ['Support children to stay in school', 'Connect families with basic health services', 'Plant and look after native trees', 'Help women build practical livelihood skills'],
  approach: 'Sample approach: listen first, plan with the community, act in small steps and report honestly.',
  areasOfWork: [
    { title: 'Education', description: 'Learning support and school supplies.' },
    { title: 'Healthcare', description: 'Awareness sessions and health camps.' },
    { title: 'Environment', description: 'Plantation and clean-up drives.' },
    { title: 'Animal welfare', description: 'Feeding and basic care for street animals.' },
  ],
  founder: { name: 'Sample Founder', designation: 'Founder (placeholder)', message: 'This message is a placeholder. Write a short, personal note about why the organisation exists.', biography: 'Placeholder biography.' },
  structure: [
    { title: 'Governing body', description: 'Sample entry: sets direction and oversees finances.' },
    { title: 'Programme team', description: 'Sample entry: plans and runs campaigns.' },
    { title: 'Volunteer network', description: 'Sample entry: supports field and remote tasks.' },
  ],
  achievements: [{ title: 'Sample achievement', description: 'Replace with a real, verifiable achievement or delete this entry.', year: '' }],
  address: 'Sample address, Sample City 000000, India',
  phone: '+91 00000 00000',
  email: 'hello@sample.invalid',
  officeHours: 'Monday to Saturday, 10:00 to 17:00 (sample)',
  footerText: 'Demonstration content. This is not a real organisation and no donation should be sent using the sample details.',
  copyrightText: 'Sample Seva Foundation (demonstration)',
};

/** Deliberately unusable payment details, so that nobody can send money by mistake. */
export const DONATION_SETTINGS = {
  upiId: 'demo-only@sampleonly',
  upiName: 'SAMPLE - DO NOT PAY',
  bank: { accountHolder: 'SAMPLE - DO NOT PAY', bankName: 'Sample Bank (not real)', accountNumber: '000000000000', ifsc: 'SMPL0000000', branch: 'Sample branch', accountType: 'Current' },
  instructions: 'These are sample payment details for demonstration. Do not send money. The organisation must replace them with its own verified details.',
  minimumAmount: 100,
  suggestedAmounts: [500, 1000, 2500, 5000],
};

export const CATEGORIES = [
  ['Child Welfare', 'education', 'Safety, nutrition and care for children.'],
  ['Education', 'education', 'Learning support, supplies and community classrooms.'],
  ['Women’s Empowerment', 'women', 'Skills, livelihoods and peer support.'],
  ['Healthcare', 'health', 'Health camps and awareness.'],
  ['Environmental Sustainability', 'trees', 'Plantation, water bodies and clean-up work.'],
  ['Animal Welfare', 'animals', 'Food and basic care for animals.'],
  ['Food Distribution', 'food', 'Meals and essential supplies in difficult times.'],
  ['Tribal Welfare', 'tribal', 'Community-led development with tribal families.'],
];

/** [title, category, image, target, status, featured, startOffsetDays, endOffsetDays, summary] */
export const CAMPAIGNS = [
  ['Learning corners for evening study', 'Education', 'education', 150000, 'Published', true, -60, 75, 'Light, books and a mentor for children who have no quiet place to study after school.'],
  ['A thousand native saplings', 'Environmental Sustainability', 'trees', 120000, 'Published', true, -30, 120, 'Plant native species and look after them through their first dry season.'],
  ['Neighbourhood health camps', 'Healthcare', 'health', 200000, 'Published', true, -45, 60, 'Screening and health guidance close to where families live.'],
  ['Tailoring skills for self-reliance', 'Women’s Empowerment', 'women', 175000, 'Published', false, -20, 100, 'A practical course with shared machines and help finding first orders.'],
  ['Meals and care for street animals', 'Animal Welfare', 'animals', 80000, 'Published', false, -15, 45, 'Regular feeding, clean water and first aid for animals in the neighbourhood.'],
  ['Clean water for the village pond', 'Environmental Sustainability', 'river', 90000, 'Completed', false, -240, -40, 'A community clean-up and planting around a shared water body.'],
  ['Warm meals during heavy rain', 'Food Distribution', 'food', 100000, 'Published', false, -5, 30, 'Cooked meals and dry rations for families affected by flooding.'],
  ['Hamlet school supply drive', 'Tribal Welfare', 'tribal', 60000, 'Draft', false, 10, 90, 'School bags, books and footwear for children in remote hamlets.'],
];

/** [name, description, unit amount, unit label, campaign title or null, occasion, image] */
export const PACKAGES = [
  ['Study kit', 'Notebooks and stationery for one learner.', 350, 'kit', 'Learning corners for evening study', '', 'education'],
  ['Sapling and guard', 'One native sapling with a protective guard.', 150, 'sapling', 'A thousand native saplings', '', 'trees'],
  ['Feed an animal for a week', 'Meals and water for one animal.', 200, 'animal', 'Meals and care for street animals', '', 'animals'],
  ['Birthday meal', 'Share a celebration meal with a group of children.', 2500, 'meal', null, 'Birthday', 'food'],
  ['Anniversary grove', 'Plant a small group of trees to mark a year together.', 1500, 'grove', null, 'Anniversary', 'trees'],
  ['Wedding blessing', 'Support a skills session in the couple’s name.', 3000, 'session', null, 'Wedding', 'women'],
  ['Graduation gift', 'Pass learning on with a set of books.', 1000, 'set', null, 'Graduation', 'education'],
  ['In loving memory', 'A health camp contribution dedicated to someone remembered.', 2000, 'dedication', null, 'Memorial', 'health'],
];

export const TEAM = [
  ['Sample Founder', 'Founder (placeholder)', 'Leadership', 'Board', 'person-1'],
  ['Sample Director', 'Programme Director (placeholder)', 'Leadership', 'Programmes', 'person-2'],
  ['Sample Coordinator', 'Volunteer Coordinator (placeholder)', 'Team', 'Volunteers', 'person-3'],
  ['Sample Field Lead', 'Field Lead (placeholder)', 'Team', 'Programmes', 'person-4'],
  ['Sample Accountant', 'Accounts (placeholder)', 'Team', 'Administration', 'person-5'],
];

/** [title, category, image, start offset in days, duration hours, capacity, summary] */
export const EVENTS = [
  ['Community health camp', 'Health Camp', 'health', 12, 6, 80, 'Basic screening and health guidance for all ages.'],
  ['Weekend plantation drive', 'Plantation Drive', 'trees', 20, 4, 50, 'Plant native saplings and learn how to care for them.'],
  ['Volunteer orientation', 'Training', 'community', 8, 3, 40, 'Meet the team and learn how volunteering works.'],
  ['Evening of community stories', 'Community Meet', 'event', 34, 3, 0, 'An open evening to hear from families and volunteers.'],
  ['School supplies collection', 'Awareness Drive', 'education', -35, 5, 60, 'Collecting and sorting supplies for the new term.'],
  ['Pond clean-up morning', 'Awareness Drive', 'river', -70, 4, 0, 'Neighbours and volunteers cleared the pond edge together.'],
];

/** [title, category, image, days ago, excerpt] */
export const NEWS = [
  ['Evening study corner finds a steady rhythm', 'Success Stories', 'education', 6, 'Sample story: a shared room, two volunteers and a timetable that children helped to write.'],
  ['From first stitch to first order', 'Success Stories', 'women', 18, 'Sample story: a tailoring group takes on its first small order together.'],
  ['Saplings that made it through summer', 'Success Stories', 'trees', 29, 'Sample story: a watering rota kept young trees alive through the hottest weeks.'],
  ['Health camp planning meeting', 'NGO Meeting Updates', 'health', 3, 'Sample update from a planning meeting for the next neighbourhood camp.'],
  ['Pond clean-up completed', 'Project Completion', 'river', 40, 'Sample completion note for the village pond campaign.'],
  ['Understanding public health schemes', 'Awareness Articles', 'community', 11, 'Sample article on how to find official information about government health schemes.'],
  ['Why I joined on Saturdays', 'Volunteer Stories', 'community', 9, 'Sample story: a first-time volunteer describes a first morning in the field. Not a real testimonial.'],
  ['Volunteer orientation dates announced', 'Announcements', 'event', 2, 'Sample announcement inviting new volunteers to an orientation session.'],
];

export const ALBUMS = [
  ['Learning and play', 'Campaigns', ['education', 'tribal', 'community', 'event'], 'Learning corners for evening study'],
  ['Green work', 'Campaigns', ['trees', 'river', 'hero', 'water'], 'A thousand native saplings'],
  ['Care in the community', 'Community', ['health', 'food', 'relief', 'animals', 'women'], null],
];

/** [title, category, file, description] */
export const DOCUMENTS = [
  ['Sample annual report', 'Annual Reports', 'annual-report.pdf', 'Demonstration document. It contains no real figures.'],
  ['Sample project report', 'Project Reports', 'project-report.pdf', 'Demonstration project report layout.'],
  ['Sample awareness guide', 'Publications', 'awareness-guide.pdf', 'Demonstration awareness material.'],
];

/** Private HR records: [name, code, designation, department, employment type, status, joined (days from today)] */
export const STAFF = [
  ['Sample Staff One', 'SAMPLE-001', 'Programme Coordinator (placeholder)', 'Programmes', 'Employee', 'Active', -420],
  ['Sample Staff Two', 'SAMPLE-002', 'Accounts Consultant (placeholder)', 'Finance', 'Consultant', 'On Leave', -200],
];

/** Administrative records: [title, type, reference, recorded (days from today)] */
export const ADMIN_RECORDS = [
  ['Sample volunteer safety policy', 'Policy', 'SAMPLE/POL/01', -90],
  ['Sample committee meeting minutes', 'Meeting Minutes', 'SAMPLE/MIN/01', -14],
];
