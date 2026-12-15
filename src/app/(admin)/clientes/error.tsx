"use client";

import { Icon } from "@/components/ui/icon";

export default function ClientsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="grid min-h-[420px] place-items-center rounded-3xl border border-line/80 bg-surface px-6 text-center shadow-[var(--shadow-sm)]"><div className="max-w-md"><div className="mx-auto grid size-14 place-items-center rounded-2xl border border-danger/15 bg-danger-soft text-danger"><Icon name="close" className="size-6" /></div><h1 className="mt-5 text-xl font-semibold text-strong">Não foi possível carregar o CRM</h1><p className="mt-2 text-sm leading-6 text-muted">A conexão pode estar indisponível ou seu acesso mudou. Nenhum dado foi alterado.</p><button type="button" onClick={reset} className="mt-5 h-10 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand shadow-[var(--shadow-sm)] hover:bg-brand-strong">Tentar novamente</button></div></section>;
}
