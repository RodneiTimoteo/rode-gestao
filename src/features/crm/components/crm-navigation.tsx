import Link from "next/link";
import { Icon } from "@/components/ui/icon";

export function CrmNavigation({ active }: { active: "clients" | "pipeline" }) {
  return (
    <nav aria-label="Navegação do CRM" className="glass-panel mb-4 flex w-fit max-w-full overflow-x-auto rounded-2xl p-1">
      <Link
        href="/clientes"
        aria-current={active === "clients" ? "page" : undefined}
        className={`flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold outline-none transition-[background-color,color,box-shadow,transform] duration-200 focus-visible:ring-4 focus-visible:ring-brand-soft ${active === "clients" ? "bg-brand text-on-brand shadow-[var(--shadow-sm)]" : "text-muted hover:-translate-y-px hover:bg-soft hover:text-strong"}`}
      >
        <Icon name="users" className="size-4" /> Clientes
      </Link>
      <Link
        href="/clientes/funil"
        aria-current={active === "pipeline" ? "page" : undefined}
        className={`flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold outline-none transition-[background-color,color,box-shadow,transform] duration-200 focus-visible:ring-4 focus-visible:ring-brand-soft ${active === "pipeline" ? "bg-brand text-on-brand shadow-[var(--shadow-sm)]" : "text-muted hover:-translate-y-px hover:bg-soft hover:text-strong"}`}
      >
        <Icon name="columns" className="size-4" /> Funil comercial
      </Link>
    </nav>
  );
}
