import { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { useDispatch } from 'react-redux';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Minus, Plus } from 'lucide-react';
import { api } from '@/services/api';
import { submissionRecorded } from '@/store/slices/donationSlice';
import { applyServerError, toFormData } from '@/utils/forms';
import { money, toDateInput } from '@/utils/format';
import { IMAGE_TYPES, MB } from '@/utils/validation';
import { OCCASIONS } from '@/constants';
import { CheckboxField, FileField, Honeypot, SelectField, TextAreaField, TextField } from '@/components/forms/Fields';
import { useFileInput } from '@/components/forms/useFileInput';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Feedback';
import { SampleBadge } from '@/components/common/StatusBadge';
import { cx } from '@/utils/cx';
import { donationSchema } from './schema';
import { PaymentDetails } from './PaymentDetails';

const proofRules = { types: [...IMAGE_TYPES, 'application/pdf'], maxBytes: 5 * MB };
const photoRules = { types: IMAGE_TYPES, maxBytes: 5 * MB };

const Step = ({ number, title, children }) => (
  <fieldset className="border-t border-line pt-6">
    <legend className="float-left mb-5 flex w-full items-center gap-3 font-display text-xl font-bold">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm text-on-primary" aria-hidden="true">{number}</span>
      {title}
    </legend>
    <div className="clear-left grid gap-4 sm:grid-cols-2">{children}</div>
  </fieldset>
);

const choice = (selected) => cx('min-h-11 rounded-brand border px-4 py-2 text-sm font-semibold', selected ? 'border-primary bg-primary text-on-primary' : 'border-primary/35 bg-white text-primary hover:bg-tint');

export function DonationForm({ details, campaigns, packages, initial, user }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const proof = useFileInput(proofRules);
  const photo = useFileInput(photoRules);
  const [failure, setFailure] = useState('');
  const [selection, setSelection] = useState(() => ({ id: initial.packageId, quantity: 1 }));

  const methods = [details.upi && 'UPI', details.bank && 'Bank Transfer'].filter(Boolean);
  const schema = useMemo(() => donationSchema(details.minimumAmount || 1), [details.minimumAmount]);
  const initialPackage = packages.find((p) => p._id === initial.packageId);

  const { register, handleSubmit, setValue, setError, control, formState: { errors, isSubmitting, submitCount } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      campaign: initialPackage?.campaign?._id ?? initial.campaign,
      donationPurpose: initial.purpose || details.purposes[0] || '',
      amount: initialPackage ? String(initialPackage.unitAmount) : initial.amount,
      donorName: user?.name ?? '', donorEmail: user?.email ?? '', donorPhone: user?.phone ?? '', address: '', pan: '', donorMessage: '', isAnonymous: false,
      occasionType: initial.occasion, honoree: '', occasionDate: '',
      paymentMethod: methods[0] ?? '', transactionReference: '', transactionDate: toDateInput(new Date()), consent: false, website: '',
    },
  });
  const [campaign, amount, method, occasion, anonymous] = useWatch({ control, name: ['campaign', 'amount', 'paymentMethod', 'occasionType', 'isAnonymous'] });

  const available = packages.filter((p) => (p.campaign ? p.campaign._id === campaign : true) && (!p.occasion || p.occasion === occasion));
  const chosen = available.find((p) => p._id === selection.id) ?? null;
  const campaignName = campaigns.find((c) => c._id === campaign)?.title;

  const choosePackage = (pack, quantity = 1) => {
    setSelection({ id: pack?._id ?? '', quantity });
    if (!pack) return;
    if (pack.campaign) setValue('campaign', pack.campaign._id);
    setValue('amount', String(pack.unitAmount * quantity), { shouldValidate: submitCount > 0 });
  };
  const chooseAmount = (value) => {
    setSelection({ id: '', quantity: 1 });
    setValue('amount', String(value), { shouldValidate: submitCount > 0 });
  };

  const submit = handleSubmit(async (values) => {
    setFailure('');
    if (!proof.file) {
      proof.fail('Attach a screenshot or PDF of your payment');
      return;
    }
    if (photo.error) return;
    try {
      const body = toFormData({ ...values, ...(chosen && { packageId: chosen._id, quantity: selection.quantity }) }, { screenshot: proof.file, ...(!values.isAnonymous && photo.file && { photo: photo.file }) });
      const response = await api.post('/donations', body, { timeout: 90000 });
      dispatch(submissionRecorded({ ...response.data.data, email: values.donorEmail }));
      navigate(`/donate/confirmation?reference=${encodeURIComponent(response.data.data.reference)}`);
    } catch (error) {
      const parsed = applyServerError(error, setError);
      const onProof = parsed.fields.find((f) => f.field === 'screenshot');
      if (onProof) proof.fail(onProof.message);
      setFailure(parsed.message);
    }
  }, () => { if (!proof.file) proof.fail('Attach a screenshot or PDF of your payment'); });

  if (!methods.length) return <Notice tone="warning" title="Donations are not open yet">Payment details have not been published. Please <Link className="link" to="/contact">contact us</Link>.</Notice>;

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <Step number={1} title="Choose your gift">
        <SelectField label="Campaign" className="sm:col-span-2" placeholder="Where it is needed most" options={campaigns.map((c) => ({ value: c._id, label: c.title }))}
          registration={register('campaign', { onChange: () => setSelection({ id: '', quantity: 1 }) })} error={errors.campaign} />
        <SelectField label="Occasion" placeholder="No special occasion" options={OCCASIONS} registration={register('occasionType')} error={errors.occasionType} hint="Optional. Give to mark a day that matters to you." />
        <SelectField label="Donation purpose" required options={details.purposes} registration={register('donationPurpose')} error={errors.donationPurpose} />
        {occasion && (
          <>
            <TextField label={occasion === 'Memorial' ? 'In memory of' : 'In honour of'} registration={register('honoree')} error={errors.honoree} maxLength={120} />
            <TextField label="Date of the occasion" type="date" registration={register('occasionDate')} error={errors.occasionDate} />
          </>
        )}
        {available.length > 0 && (
          <div className="sm:col-span-2">
            <p className="label" id="packages-label">Gift packages</p>
            <ul className="grid gap-2 sm:grid-cols-2" aria-labelledby="packages-label">
              {available.map((p) => (
                <li key={p._id}>
                  <button type="button" aria-pressed={chosen?._id === p._id} onClick={() => choosePackage(chosen?._id === p._id ? null : p)}
                    className={cx('flex h-full w-full items-start justify-between gap-3 rounded-brand border p-3 text-left', chosen?._id === p._id ? 'border-primary bg-tint ring-1 ring-primary' : 'border-line bg-white hover:border-primary/50')}>
                    <span className="min-w-0"><span className="block text-sm font-semibold">{p.name} <SampleBadge show={p.isSample} /></span><span className="block text-[0.8125rem] text-muted">{p.description}</span></span>
                    <span className="shrink-0 text-right"><span className="block font-display font-bold text-primary">{money(p.unitAmount)}</span>{p.allowQuantity && p.unitLabel && <span className="block text-xs text-muted">per {p.unitLabel}</span>}</span>
                  </button>
                </li>
              ))}
            </ul>
            {chosen?.allowQuantity && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold">Quantity</span>
                <Button variant="secondary" size="sm" aria-label="One fewer" disabled={selection.quantity <= 1} onClick={() => choosePackage(chosen, selection.quantity - 1)}><Minus className="size-4" aria-hidden="true" /></Button>
                <output className="w-10 text-center font-semibold tabular-nums" aria-live="polite">{selection.quantity}</output>
                <Button variant="secondary" size="sm" aria-label="One more" disabled={selection.quantity >= 1000} onClick={() => choosePackage(chosen, selection.quantity + 1)}><Plus className="size-4" aria-hidden="true" /></Button>
              </div>
            )}
          </div>
        )}
        {details.suggestedAmounts?.length > 0 && (
          <div className="sm:col-span-2">
            <p className="label" id="amounts-label">Suggested amounts</p>
            <div role="group" aria-labelledby="amounts-label" className="flex flex-wrap gap-2">
              {details.suggestedAmounts.map((value) => (
                <button key={value} type="button" className={choice(!chosen && Number(amount) === value)} aria-pressed={!chosen && Number(amount) === value} onClick={() => chooseAmount(value)}>{money(value)}</button>
              ))}
            </div>
          </div>
        )}
        <TextField label="Amount (₹)" required inputMode="decimal" registration={register('amount')} error={errors.amount} readOnly={Boolean(chosen)}
          hint={chosen ? 'Set by the package. Select the package again to enter your own amount.' : `Minimum ${money(details.minimumAmount || 1)}. Giving monthly? Repeat this payment and form each month; nothing is collected automatically.`} />
      </Step>

      <Step number={2} title="Your details">
        <TextField label="Full name" required autoComplete="name" registration={register('donorName')} error={errors.donorName} />
        <TextField label="Email address" required type="email" autoComplete="email" registration={register('donorEmail')} error={errors.donorEmail} hint="Your receipt is sent here." />
        <TextField label="Phone number" required type="tel" autoComplete="tel" registration={register('donorPhone')} error={errors.donorPhone} />
        <TextField label="PAN" autoCapitalize="characters" maxLength={10} registration={register('pan')} error={errors.pan} hint="Optional. Stored encrypted." />
        <TextAreaField label="Address" className="sm:col-span-2" rows={2} autoComplete="street-address" registration={register('address')} error={errors.address} />
        <TextAreaField label="Message" className="sm:col-span-2" rows={3} maxLength={1000} registration={register('donorMessage')} error={errors.donorMessage} />
        <CheckboxField className="sm:col-span-2" label="Keep my name private in public acknowledgements" registration={register('isAnonymous')} />
        <p className="hint sm:col-span-2">{anonymous
          ? 'Your name, amount and photo will not be shown on our website.'
          : 'If you leave this unticked, your name and the total you have given may be shown on our website after a team member verifies your donation.'}</p>
        {!anonymous && (
          <FileField className="sm:col-span-2" label="Your photo" accept=".jpg,.jpeg,.png,.webp" inputKey={photo.key} onSelect={photo.select} error={photo.error}
            hint="Optional. JPG, PNG or WebP up to 5 MB. If you add one, it appears beside your name on our supporters section once your donation is verified." />
        )}
      </Step>

      <Step number={3} title="Pay directly">
        <p className="text-sm sm:col-span-2">Pay <strong>{Number(amount) > 0 ? money(amount) : 'your chosen amount'}</strong> from your own banking or UPI app, then come back and complete step 4.</p>
        <div role="radiogroup" aria-label="Payment method" className="flex flex-wrap gap-2 sm:col-span-2">
          {methods.map((m) => (
            <label key={m} className={cx(choice(method === m), 'flex cursor-pointer items-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-secondary')}>
              <input type="radio" value={m} className="sr-only" {...register('paymentMethod')} />{m}
            </label>
          ))}
        </div>
        <div className="sm:col-span-2"><PaymentDetails details={details} method={method} amount={amount} /></div>
      </Step>

      <Step number={4} title="Tell us about the payment">
        <TextField label={method === 'UPI' ? 'UPI transaction ID or UTR' : 'Bank transaction reference or UTR'} required autoComplete="off" registration={register('transactionReference')} error={errors.transactionReference} hint="Shown in your banking app after payment." />
        <TextField label="Payment date" required type="date" max={toDateInput(new Date())} registration={register('transactionDate')} error={errors.transactionDate} />
        <FileField className="sm:col-span-2" label="Payment screenshot or proof" required accept=".jpg,.jpeg,.png,.webp,.pdf" inputKey={proof.key} onSelect={proof.select} error={proof.error}
          hint="JPG, PNG, WebP or PDF up to 5 MB. Hide your account balance and never include a PIN or OTP." />
        <div className="sm:col-span-2">
          <CheckboxField label={<>I have made this payment and I agree that my details and proof are used to verify it, issue a receipt and keep legally required records, as described in the <Link className="link" to="/privacy-policy" target="_blank">privacy policy</Link> and <Link className="link" to="/donation-policy" target="_blank">donation policy</Link>.</>} registration={register('consent')} error={errors.consent} />
        </div>
        <Honeypot registration={register('website')} />
        {failure && <Notice tone="danger" className="sm:col-span-2" title="Your donation was not submitted">{failure} Your entries are still here.</Notice>}
        <div className="sm:col-span-2">
          <Button type="submit" loading={isSubmitting} className="w-full sm:w-auto">{isSubmitting ? 'Submitting' : `Submit ${Number(amount) > 0 ? money(amount) : 'donation'} for verification`}</Button>
          <p className="hint">Submitting does not confirm the payment. A team member checks it against bank records before it counts{campaignName ? ` towards “${campaignName}”` : ''}.</p>
        </div>
      </Step>
    </form>
  );
}
