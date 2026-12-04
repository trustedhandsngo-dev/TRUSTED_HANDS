import { toast } from 'sonner';
import { AutoForm } from '@/features/admin/form/AutoForm';
import { useCampaignSource, useTaxonomy } from '@/features/admin/options';
import { useFileInput } from '@/components/forms/useFileInput';
import { FileField } from '@/components/forms/Fields';
import { Notice } from '@/components/common/Feedback';
import { useAuth } from '@/hooks/useAuth';
import { request } from '@/services/api';
import { toFormData } from '@/utils/forms';
import { IMAGE_TYPES, MB } from '@/utils/validation';
import { OCCASIONS, PAYMENT_METHODS } from '@/constants';

const PROOF = { types: [...IMAGE_TYPES, 'application/pdf'], maxBytes: 5 * MB };

/** Records a transfer received outside the website. It stays pending unless verified deliberately. */
export function OfflineDonation({ onSaved, onCancel }) {
  const { can } = useAuth();
  const purposes = useTaxonomy('donationPurposes');
  const campaignSource = useCampaignSource();
  const proof = useFileInput(PROOF);
  const fields = [
    { name: 'donorName', label: 'Donor name', required: true, minLength: 2, maxLength: 120 },
    { name: 'donorEmail', label: 'Email', type: 'email', hint: 'The receipt is emailed here.' },
    { name: 'donorPhone', label: 'Phone', type: 'phone' },
    { name: 'pan', label: 'PAN', maxLength: 10, hint: 'Optional. Stored encrypted.' },
    { name: 'address', label: 'Address', type: 'textarea', rows: 2, maxLength: 500 },
    { name: 'amount', label: 'Amount (₹)', type: 'number', required: true, min: 1 },
    { name: 'campaign', label: 'Campaign', type: 'relation', source: campaignSource, placeholder: 'General donation', omitEmpty: true },
    { name: 'donationPurpose', label: 'Purpose', type: 'select', required: true, options: purposes },
    { name: 'paymentMethod', label: 'Payment method', type: 'select', required: true, options: PAYMENT_METHODS },
    { name: 'transactionReference', label: 'Transaction reference', required: true, minLength: 6, maxLength: 60 },
    { name: 'transactionDate', label: 'Payment date', type: 'date', required: true },
    { name: 'occasionType', label: 'Occasion', type: 'select', options: OCCASIONS, placeholder: 'None', default: '', omitEmpty: true },
    { name: 'honoree', label: 'In honour or memory of', maxLength: 120 },
    { name: 'occasionDate', label: 'Occasion date', type: 'date', omitEmpty: true },
    { name: 'donorMessage', label: 'Message', type: 'textarea', rows: 2, maxLength: 1000 },
    { name: 'isAnonymous', label: 'Keep the donor anonymous in public', type: 'checkbox' },
    ...(can('donations.verify') ? [{ name: 'verifyNow', label: 'I have confirmed this money was received. Verify it now and issue a receipt.', type: 'checkbox' }] : []),
  ];
  const save = async (payload) => {
    if (proof.error) throw new Error(proof.error);
    const response = await request({ method: 'post', url: '/donations/manage/offline', data: toFormData(payload, { screenshot: proof.file }), timeout: 120000 });
    toast.success(response.message);
    onSaved(response.data);
  };
  return (
    <div className="space-y-4">
      <Notice>Use this for transfers confirmed outside the website. Never record UPI PINs, one-time passwords, card numbers or banking passwords.</Notice>
      <AutoForm fields={fields} onSubmit={save} onCancel={onCancel} submitLabel="Record donation">
        <FileField label="Proof of payment" hint="Optional. JPG, PNG, WebP or PDF up to 5 MB." accept=".jpg,.jpeg,.png,.webp,.pdf" inputKey={proof.key} onSelect={proof.select} error={proof.error} />
      </AutoForm>
    </div>
  );
}
