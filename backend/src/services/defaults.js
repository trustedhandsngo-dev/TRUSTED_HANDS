/**
 * Starting content created once on a fresh database, so every required page exists before an
 * administrator has written anything. Wording is a neutral draft and is flagged for review.
 */
export const DEFAULT_PAGES = [
  {
    slug: 'volunteer-information',
    title: 'Volunteer with us',
    summary: 'Give a few hours or a particular skill. There is no fee to volunteer.',
    content: `## Why volunteer with us
Volunteers are how our work reaches people. Your time helps plan activities, run events and keep supporters informed.

## Volunteer opportunities
- Field work with the communities we serve
- Event support, registration and coordination
- Teaching, mentoring and awareness sessions
- Photography, writing, design and social media
- Office support, data entry and fundraising help
- Remote tasks you can do from home

## Volunteer benefits
- A clear role and a coordinator to ask for help
- Certificates of participation after approved service
- A dashboard showing your tasks, events and attendance
- The chance to learn new skills alongside a team`,
    items: [
      { group: 'Volunteering', question: 'Do I need experience?', answer: 'No. Tell us what you can do and how much time you have. A coordinator will suggest a suitable role.' },
      { group: 'Volunteering', question: 'Is there a fee to volunteer?', answer: 'No. Volunteering is free. Please never pay anyone to be accepted.' },
      { group: 'Volunteering', question: 'How long does approval take?', answer: 'A coordinator reviews each application and may ask for more information. You receive an email when a decision is made.' },
      { group: 'Volunteering', question: 'Can I volunteer from another city?', answer: 'Yes, where remote tasks are available. Choose Remote / online as your working area.' },
    ],
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    summary: 'What information we collect, why we collect it and how it is protected.',
    content: `## What we collect
We collect the details you give us when you donate, apply to volunteer, register for an event, send a message or subscribe to updates. For donations this includes your name, contact details, the amount, the transaction reference and the payment proof you upload. A PAN is collected only if you choose to provide it.

## What we never ask for
We never ask for your UPI PIN, one-time password, card number, card verification value or internet banking password. Do not include them in any form, message or screenshot.

## How we use it
- To verify donations and issue receipts.
- To manage volunteer applications, tasks, attendance and events.
- To answer your questions.
- To meet legal and accounting duties.

## Who can see it
Only authorised team members can see personal information, and each person sees only what their role needs. Payment proof, resumes and identity details are stored privately. If you choose to donate anonymously, your name is not shown publicly, although our records still hold it.

## Service providers
We use hosting, database, media storage and email delivery providers to run this website. They process information on our behalf.

## Retention and your choices
We keep records for as long as law and good accounting practice require. You may ask us to see, correct or delete your information, subject to those duties. Contact us using the details on the Contact page.`,
  },
  {
    slug: 'terms',
    title: 'Terms of Use',
    summary: 'The terms that apply when you use this website.',
    content: `## Using this website
Use this website lawfully and give accurate information. Do not attempt to disrupt it, access accounts that are not yours or submit false transaction details.

## Accounts
Keep your password private. Tell us promptly if you believe someone else has used your account. We may suspend accounts that are misused.

## Content
Text, photographs and documents on this website belong to the organisation or are used with permission. Ask before republishing them.

## External links
Links to other websites are provided for convenience. We are not responsible for their content.

## Changes
We may update these terms. The version on this page is the one that applies.`,
  },
  {
    slug: 'donation-policy',
    title: 'Donation Policy',
    summary: 'How manual UPI and bank-transfer donations are submitted, verified and receipted.',
    content: `## How to donate
Pay by UPI or bank transfer using only the details shown on our Donate page, then submit the transaction reference and payment proof through the donation form.

## Verification
Every donation starts as pending. A team member compares your submission with our bank records. Uploading a screenshot does not by itself verify a payment. Only verified donations count towards campaign totals.

## Receipts
A receipt is issued after verification and sent to the email address you provide. A submission acknowledgement is not a receipt.

## Rejected submissions
If a payment cannot be matched, the submission is rejected with a reason. You may contact us with your bank reference.

## Use of funds
Donations are applied to the campaign or purpose you select. If a campaign receives more than it needs or cannot continue, funds may be applied to similar work.

## Tax benefits
A tax benefit applies only if it is expressly stated on your receipt.`,
  },
  {
    slug: 'refund-policy',
    title: 'Refund Policy',
    summary: 'When a donation can be returned and how to ask.',
    content: `## General position
Donations are voluntary and are normally not refunded.

## Mistakes
If you paid the wrong amount or paid twice, write to us within 7 days with your reference number and bank details of the transaction. We will check our records and reply.

## How refunds are made
An approved refund is returned to the account the money came from. If a receipt was issued, it is cancelled. Never share your UPI PIN or a one-time password; we do not need either to refund you.`,
  },
  {
    slug: 'volunteer-guidelines',
    title: 'Volunteer Guidelines',
    summary: 'What we expect from volunteers and what volunteers can expect from us.',
    content: `## Applying
Applications are reviewed by our team. Dashboard access is given only after approval.

## Conduct
- Treat everyone with dignity and respect.
- Follow the safety instructions of the activity coordinator.
- Protect the privacy of the people we work with. Ask for consent before photographing anyone, and never photograph children without the permission of a parent or guardian and the coordinator.
- Do not collect money in the organisation's name unless you have written authorisation.

## Commitment
Tell your coordinator early if you cannot attend or complete a task.

## Concerns
Report any safety or safeguarding concern to your coordinator or through the Contact page immediately.`,
  },
  {
    slug: 'disclaimer',
    title: 'Disclaimer',
    summary: 'Limits on the information published on this website.',
    content: `## General information
We try to keep the information on this website accurate and current, but we cannot guarantee that it is complete or free from error.

## Impact descriptions
Descriptions of what a contribution may support are illustrations. Actual costs and outcomes vary.

## Professional advice
Nothing here is legal, tax, medical or financial advice. Please consult a qualified professional.`,
  },
  {
    slug: 'faq',
    title: 'Frequently Asked Questions',
    summary: 'Answers about donations, receipts, volunteering and events.',
    content: '',
    items: [
      { group: 'Donations', question: 'Is there an online payment gateway?', answer: 'No. You pay directly by UPI or bank transfer and then submit the transaction details for verification.' },
      { group: 'Donations', question: 'When will I get my receipt?', answer: 'After a team member has matched your payment with our records. We then email the receipt to the address you gave.' },
      { group: 'Donations', question: 'How do I check the status of my donation?', answer: 'Open the donation confirmation page and enter your reference number with the same email address you used.' },
      { group: 'Donations', question: 'Will you ever ask for my UPI PIN or OTP?', answer: 'Never. No one from the organisation needs your UPI PIN, one-time password or card details.' },
      { group: 'Volunteering', question: 'Can I use the volunteer dashboard as soon as I apply?', answer: 'You can sign in to check your application status. The full dashboard opens after approval.' },
      { group: 'Events', question: 'Do I need an account to register for an event?', answer: 'No. Enter your name, email and phone number. We send a confirmation by email.' },
    ],
  },
];

/** Homepage sections in the order a visitor meets them. Every field is editable in the dashboard. */
export const DEFAULT_HOME_SECTIONS = [
  { type: 'hero', eyebrow: 'Community-led work', title: 'Small, steady help changes how a neighbourhood lives', description: 'Support education, health, the environment and animal care. Every donation is checked by a person before it is counted.', buttons: [{ label: 'Donate now', url: '/donate', style: 'primary' }, { label: 'Explore campaigns', url: '/campaigns', style: 'secondary' }] },
  { type: 'intro', eyebrow: 'Who we are', title: 'Working alongside the people we serve', buttons: [{ label: 'Read more about us', url: '/about', style: 'secondary' }], background: 'white' },
  { type: 'stats', eyebrow: 'Our reach', title: 'Progress so far', background: 'dark' },
  { type: 'campaigns', eyebrow: 'Current campaigns', title: 'Choose where your support goes', limit: 3, buttons: [{ label: 'All campaigns', url: '/campaigns', style: 'secondary' }] },
  {
    type: 'steps', eyebrow: 'How donations work', title: 'Six steps from payment to receipt', background: 'white',
    items: [
      { title: 'Choose a campaign', description: 'Pick a campaign or a general purpose.' },
      { title: 'Select an amount', description: 'Use a suggested amount or enter your own.' },
      { title: 'Pay by UPI or bank transfer', description: 'Use only the details shown on the Donate page.' },
      { title: 'Submit the transaction', description: 'Send the reference number and payment proof.' },
      { title: 'We verify it', description: 'A team member matches it with our bank records.' },
      { title: 'Receive your receipt', description: 'The receipt arrives by email after approval.' },
    ],
  },
  {
    type: 'impact', eyebrow: 'What support can do', title: 'Examples of what a contribution supports', description: 'Illustrations only. Actual costs vary by place and season.', background: 'tint',
    items: [
      { value: '₹500', title: 'Learning supplies', description: 'Notebooks and basic stationery for a learner.', url: '/donate?amount=500' },
      { value: '₹1,500', title: 'Saplings and care', description: 'Planting and early maintenance for a small group of saplings.', url: '/donate?amount=1500' },
      { value: '₹5,000', title: 'Community health day', description: 'A contribution towards supplies for a local health camp.', url: '/donate?amount=5000' },
    ],
  },
  { type: 'occasions', eyebrow: 'Give on a special day', title: 'Mark a birthday, anniversary or memory', description: 'Dedicate a donation to an occasion or a person.', buttons: [{ label: 'Donate for an occasion', url: '/donate?occasion=Birthday', style: 'primary' }] },
  { type: 'stories', eyebrow: 'Success stories', title: 'What changed on the ground', limit: 3, background: 'white', buttons: [{ label: 'More stories', url: '/news?category=Success%20Stories', style: 'secondary' }] },
  { type: 'events', eyebrow: 'Upcoming events', title: 'Come and take part', limit: 3, buttons: [{ label: 'All events', url: '/events', style: 'secondary' }] },
  { type: 'news', eyebrow: 'Latest news', title: 'Updates from the field', limit: 3, background: 'white', buttons: [{ label: 'All news', url: '/news', style: 'secondary' }] },
  { type: 'gallery', eyebrow: 'Gallery', title: 'Moments from our work', limit: 4, buttons: [{ label: 'View gallery', url: '/gallery', style: 'secondary' }] },
  { type: 'volunteer', eyebrow: 'Volunteer', title: 'Your time and skills matter', description: 'Teaching, photography, design, fundraising and fieldwork: there is a place for each.', background: 'dark', buttons: [{ label: 'Join as a volunteer', url: '/volunteer', style: 'primary' }] },
  {
    type: 'transparency', eyebrow: 'Transparency', title: 'How donations are checked and recorded', description: 'Pending and rejected submissions are never counted. Receipts are issued only after verification and can be checked online.', background: 'white',
    items: [
      { title: 'Person-verified payments', description: 'Each submission is compared with bank records before it counts.' },
      { title: 'Checkable receipts', description: 'Every receipt has a unique number and an online verification page.', },
      { title: 'Published documents', description: 'Reports and policies are available in the digital library.', url: '/library' },
    ],
    buttons: [{ label: 'Open the digital library', url: '/library', style: 'secondary' }],
  },
];

/** The cause areas offered when a new campaign is created. Administrators can rename, hide or delete them. */
export const DEFAULT_CATEGORIES = [
  'Child Welfare', 'Education', 'Women’s Empowerment', 'Gender Equality', 'Healthcare', 'Blood Donation', 'Tree Plantation', 'River Cleaning',
  'Disaster Relief', 'Plastic Pollution', 'Animal Welfare', 'Skill Development', 'Environmental Sustainability', 'Carbon Footprint Awareness',
  'Food Distribution', 'Swachh Bharat', 'Drug Addiction Prevention', 'Groundwater Conservation', 'Rainwater Harvesting', 'Tribal Welfare',
];
