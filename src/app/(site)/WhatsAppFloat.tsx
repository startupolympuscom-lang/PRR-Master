import { WhatsAppIcon } from "@/components/WhatsAppIcon";

/** Always-visible chat button: most Moroccan customers book over WhatsApp. Plain, labelled, no animation. */
export function WhatsAppFloat({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Nous écrire sur WhatsApp"
      className="no-print fixed right-4 bottom-4 z-40 flex h-12 items-center gap-2 bg-[#25D366] px-4 text-[15px] font-semibold text-ink shadow-[0_6px_0_0_#0b0b0c] ring-1 ring-ink transition-transform hover:-translate-y-0.5 md:right-6 md:bottom-6"
    >
      <WhatsAppIcon size={20} />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
