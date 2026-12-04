import { z } from 'zod';
import { email, optionalText, pan, phone, text } from '@/utils/validation';
import { money, toDateInput } from '@/utils/format';

export const donationSchema = (minimum = 1) => z.object({
  campaign: z.string(),
  donationPurpose: z.string().min(1, 'Choose a purpose'),
  amount: z.string().trim()
    .min(1, 'Enter an amount')
    .regex(/^\d+(\.\d{1,2})?$/, 'Use digits, with at most two decimal places')
    .refine((v) => Number(v) >= minimum, `The minimum donation is ${money(minimum)}`)
    .refine((v) => Number(v) <= 1e9, 'That amount is too large'),
  donorName: text('your full name', 2, 120),
  donorEmail: email,
  donorPhone: phone,
  address: optionalText(500),
  pan,
  donorMessage: optionalText(1000),
  isAnonymous: z.boolean(),
  occasionType: z.string(),
  honoree: optionalText(120),
  occasionDate: z.string(),
  paymentMethod: z.string().min(1, 'Choose how you paid'),
  transactionReference: z.string().trim()
    .min(6, 'Enter the full reference, at least 6 characters')
    .max(60, 'Use 60 characters or fewer')
    .regex(/^[A-Za-z0-9 /_-]+$/, 'Use letters and digits only'),
  transactionDate: z.string()
    .min(1, 'Choose the payment date')
    // Compared as India calendar days: parsing the day as UTC midnight would reject today's date before 05:30.
    .refine((v) => v <= toDateInput(new Date()), 'The payment date cannot be in the future')
    .refine((v) => new Date(v).getTime() > Date.now() - 399 * 86400000, 'That date is too old. Please contact us instead.'),
  consent: z.literal(true, { error: 'Accept the privacy notice to continue' }),
  website: z.string().optional(),
});
