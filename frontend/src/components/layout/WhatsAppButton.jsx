import { MessageCircle } from 'lucide-react';
import { useSelector } from 'react-redux';
import { whatsappLink } from '@/utils/whatsapp';

/** A floating chat button on every public page. It opens WhatsApp to the contact number from the Organization page. */
export function WhatsAppButton() {
  const org = useSelector((s) => s.organization.data);
  const href = whatsappLink(org?.phone, 'Hi');
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      title="Chat with us on WhatsApp"
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lift transition-transform hover:scale-105 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E] sm:right-6 sm:bottom-6 print:hidden"
    >
      <span aria-hidden="true" className="absolute inset-0 rounded-full bg-[#25D366] opacity-40 motion-safe:animate-ping [animation-iteration-count:3]" />
      <MessageCircle className="relative size-7" aria-hidden="true" />
    </a>
  );
}
