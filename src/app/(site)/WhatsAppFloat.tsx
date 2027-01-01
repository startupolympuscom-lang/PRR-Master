import { WhatsAppIcon } from "@/components/WhatsAppIcon";

/** Always-visible chat button: most Moroccan customers book over WhatsApp. */
export function WhatsAppFloat({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Nous écrire sur WhatsApp"
      className="no-print group fixed right-4 bottom-4 z-40 flex h-14 items-center gap-0 overflow-hidden rounded-full bg-[#25D366] pr-[1.125rem] pl-[1.125rem] text-ink shadow-[0_18px_40px_-12px_rgba(0,0,0,.45)] transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:gap-2.5 hover:pr-6 md:right-6 md:bottom-6"
    >
      <WhatsAppIcon size={22} className="shrink-0" />
      <span className="max-w-0 overflow-hidden text-sm font-semibold whitespace-nowrap transition-all duration-500 group-hover:max-w-[12rem]">
        Une question ? Écrivez-nous
      </span>
    </a>
  );
}
