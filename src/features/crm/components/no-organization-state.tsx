import { Icon } from "@/components/ui/icon";

export function NoOrganizationState() {
  return (
    <section className="glass-panel relative grid min-h-[340px] place-items-center overflow-hidden rounded-[24px] px-6 py-12 text-center">
      <div aria-hidden="true" className="premium-grid pointer-events-none absolute inset-0 opacity-20" />
      <div className="relative max-w-md">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-warning-soft text-warning"><Icon name="building" className="size-6" /></div>
        <h1 className="mt-5 text-xl font-semibold text-strong">Nenhuma organização ativa</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Sua conta está autenticada, mas ainda não possui um vínculo ativo. Peça ao administrador da RODE para revisar seu acesso.</p>
      </div>
    </section>
  );
}
