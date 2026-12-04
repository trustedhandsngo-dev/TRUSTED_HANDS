export const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const rupees = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const longDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
export const dateTime = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

/** Each template returns { subject, heading, lines, rows?, action? }. All values are escaped by the layout. */
export const TEMPLATES = {
  'verify-email': (d) => ({ subject: 'Confirm your email address', heading: 'Confirm your email', lines: [`Hello ${d.name},`, 'Please confirm this email address to finish setting up your account. The link expires in 24 hours.'], action: ['Confirm email', d.url] }),
  'reset-password': (d) => ({ subject: 'Reset your password', heading: 'Reset your password', lines: [`Hello ${d.name},`, 'Use the button below within 30 minutes. If you did not ask for this, ignore this message.'], action: ['Choose a new password', d.url] }),
  'account-created': (d) => ({ subject: 'Your administrator account', heading: 'An account was created for you', lines: [`Hello ${d.name},`, 'An administrator created your account. Set your password using the button below. The link expires in 30 minutes.'], action: ['Set password', d.url] }),
  'donation-submitted': (d) => ({ subject: `Donation received for verification (${d.reference})`, heading: 'We have your donation details', lines: [`Dear ${d.name},`, 'Your transaction details are pending verification. This is not a receipt. We will email you after our team has checked the payment.'], rows: [['Reference', d.reference], ['Amount', rupees(d.amount)], ['Purpose', d.purpose]], action: ['Check status', d.url] }),
  'donation-admin': (d) => ({ subject: `New donation to verify (${d.reference})`, heading: 'A donation is waiting for verification', lines: [], rows: [['Reference', d.reference], ['Amount', rupees(d.amount)]], action: ['Open verification', d.url] }),
  'donation-verified': (d) => ({ subject: `Donation verified (${d.reference})`, heading: 'Your donation is verified', lines: [`Dear ${d.name},`, `Thank you. We have verified your payment of ${rupees(d.amount)}. Your receipt follows separately.`], rows: [['Reference', d.reference]] }),
  receipt: (d) => ({ subject: `Donation receipt ${d.receiptNumber}`, heading: 'Your donation receipt', lines: [`Dear ${d.name},`, 'Your receipt is attached. You can also download it with the secure link below, which expires in 7 days.'], rows: [['Receipt', d.receiptNumber], ['Amount', rupees(d.amount)]], action: ['Download receipt', d.url] }),
  'donation-rejected': (d) => ({ subject: `We could not verify your donation (${d.reference})`, heading: 'Donation not verified', lines: [`Dear ${d.name},`, 'We could not verify the transaction you submitted. No receipt has been issued. If money left your account, please contact us with your bank reference.'], rows: [['Reference', d.reference], ['Reason', d.reason]] }),
  'donation-reversed': (d) => ({ subject: `Correction to donation ${d.reference}`, heading: 'A verification was reversed', lines: [`Dear ${d.name},`, `The earlier verification and receipt ${d.receiptNumber} are cancelled. Please contact us if you have questions.`], rows: [['Reason', d.reason]] }),
  'receipt-failed': (d) => ({ subject: `Receipt delivery failed (${d.receiptNumber})`, heading: 'A receipt could not be emailed', lines: [d.error], rows: [['Receipt', d.receiptNumber]], action: ['Open receipts', d.url] }),
  'application-submitted': (d) => ({ subject: 'Volunteer application received', heading: 'Thank you for applying', lines: [`Dear ${d.name},`, 'We have received your volunteer application. You can check its status by signing in.'], action: ['View status', d.url] }),
  'application-admin': (d) => ({ subject: 'New volunteer application', heading: 'A volunteer application arrived', lines: [d.name], action: ['Review applications', d.url] }),
  'application-review': (d) => ({ subject: 'Your application is under review', heading: 'Application under review', lines: [`Dear ${d.name},`, 'Our volunteer team is reviewing your application.'] }),
  'application-info': (d) => ({ subject: 'We need a little more information', heading: 'About your volunteer application', lines: [`Dear ${d.name},`, 'Please sign in and reply to the question below.'], rows: [['Question', d.message]], action: ['Reply', d.url] }),
  'application-approved': (d) => ({ subject: 'Welcome, volunteer', heading: 'Your application is approved', lines: [`Dear ${d.name},`, 'Welcome to the team. Sign in to see your dashboard.'], action: ['Open dashboard', d.url] }),
  'application-rejected': (d) => ({ subject: 'Your volunteer application', heading: 'Application outcome', lines: [`Dear ${d.name},`, 'We are unable to approve your application at this time.'], rows: [['Reason', d.reason]] }),
  'task-assigned': (d) => ({ subject: `New task: ${d.title}`, heading: 'A task was assigned to you', lines: [`Dear ${d.name},`], rows: [['Task', d.title], ['Due', d.due]], action: ['View tasks', d.url] }),
  'task-updated': (d) => ({ subject: `Task updated: ${d.title}`, heading: 'A task was updated', lines: [`Dear ${d.name},`], rows: [['Task', d.title], ['Status', d.status], ['Due', d.due]], action: ['View tasks', d.url] }),
  'event-registered': (d) => ({ subject: `Registration confirmed: ${d.title}`, heading: 'You are registered', lines: [`Dear ${d.name},`], rows: [['Event', d.title], ['When', d.when], ['Where', d.where]], action: ['Event details', d.url] }),
  'event-updated': (d) => ({ subject: `Event update: ${d.title}`, heading: 'Event details changed', lines: [`Dear ${d.name},`, 'Please note the current details below.'], rows: [['Event', d.title], ['When', d.when], ['Where', d.where]], action: ['Event details', d.url] }),
  'event-cancelled': (d) => ({ subject: `Cancelled: ${d.title}`, heading: 'Event cancelled', lines: [`Dear ${d.name},`, 'We are sorry. This event or your registration has been cancelled.'], rows: [['Event', d.title], ['Reason', d.reason]] }),
  'event-feedback': (d) => ({ subject: `How was ${d.title}?`, heading: 'Share your feedback', lines: [`Dear ${d.name},`, 'Thank you for joining us.'], action: ['Give feedback', d.url] }),
  'inquiry-received': (d) => ({ subject: 'We received your message', heading: 'Thank you for writing to us', lines: [`Dear ${d.name},`, 'Our team will respond as soon as possible.'], rows: [['Subject', d.subject]] }),
  'inquiry-admin': (d) => ({ subject: 'New contact inquiry', heading: 'A new inquiry arrived', lines: [`From ${d.name}`], rows: [['Subject', d.subject]], action: ['Open inquiries', d.url] }),
  subscribed: (d) => ({ subject: 'You are subscribed to updates', heading: 'Subscription confirmed', lines: ['You will receive occasional updates from us.'], action: ['Unsubscribe', d.url] }),
};

export function renderEmail(name, data, brand) {
  const t = TEMPLATES[name](data);
  const rows = (t.rows ?? []).filter(([, v]) => v).map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#6B7770">${escapeHtml(k)}</td><td style="padding:6px 0">${escapeHtml(v)}</td></tr>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#F8F8F3;font-family:Arial,sans-serif;color:#202B26">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:560px;background:#fff;border-top:4px solid ${escapeHtml(brand.colour)}" cellpadding="0" cellspacing="0"><tr><td style="padding:28px">
<p style="margin:0 0 20px;font-weight:bold;color:${escapeHtml(brand.colour)}">${escapeHtml(brand.name)}</p>
<h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(t.heading)}</h1>
${t.lines.map((l) => `<p style="line-height:1.6">${escapeHtml(l)}</p>`).join('')}
${rows ? `<table role="presentation" style="margin:16px 0">${rows}</table>` : ''}
${t.action ? `<p style="margin:24px 0"><a href="${escapeHtml(t.action[1])}" style="background:${escapeHtml(brand.colour)};color:#fff;padding:12px 20px;text-decoration:none;border-radius:6px;display:inline-block">${escapeHtml(t.action[0])}</a></p>` : ''}
<p style="margin-top:28px;font-size:12px;color:#6B7770">${escapeHtml([brand.name, brand.address, brand.email].filter(Boolean).join(' · '))}</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: t.subject, html };
}
