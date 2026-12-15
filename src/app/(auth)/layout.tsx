import { Brand } from "@/components/layout/brand";
import { ThemeSelector } from "@/components/theme/theme-selector";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative grid min-h-screen overflow-hidden bg-canvas [background-image:var(--canvas-pattern)] lg:grid-cols-[minmax(420px,0.92fr)_1.08fr]">
      <section className="relative hidden overflow-hidden border-r border-white/10 bg-[#11110f] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div aria-hidden="true" className="absolute -left-24 top-24 size-72 rounded-full bg-[#c8a76a]/15 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-28 -right-20 size-96 rounded-full bg-[#8b651f]/20 blur-3xl" />
        <div aria-hidden="true" className="absolute inset-0 opacity-70 [background-image:linear-gradient(rgb(255_255_255/0.025)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.025)_1px,transparent_1px)] [background-size:52px_52px] [mask-image:linear-gradient(to_bottom,black,transparent_78%)]" />

        <div className="relative [&_p:first-of-type]:text-[#f7f3e9] [&_p:last-child]:text-[#d8b76f]"><Brand /></div>

        <div className="relative max-w-[32rem]">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.055] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#d8b76f] backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-[#d8b76f] shadow-[0_0_0_4px_rgb(216_183_111/0.12)]" />
            Gestão integrada
          </div>
          <h2 className="mt-7 text-[2.75rem] font-semibold leading-[1.08] tracking-[-0.05em] xl:text-[3.25rem]">Clareza para conduzir cada etapa do seu negócio.</h2>
          <p className="mt-6 max-w-md text-[15px] leading-7 text-white/62">Um ambiente privado para acompanhar clientes, projetos, propostas e a operação da RODE.</p>

          <div className="mt-10 grid max-w-md grid-cols-3 gap-2" aria-label="Princípios da plataforma">
            {['Organização', 'Confiança', 'Fluidez'].map((item) => (
              <div key={item} className="rounded-2xl border border-white/[0.08] bg-white/[0.045] px-3 py-3 text-center text-[11px] font-medium text-white/65 backdrop-blur-sm">{item}</div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-white/42">© 2026 RODE — Soluções Inteligentes</p>
      </section>

      <section className="relative flex min-h-screen items-center justify-center px-4 py-24 sm:px-8 lg:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 top-12 size-80 rounded-full bg-brand/10 blur-3xl" />
        <div className="absolute right-4 top-4 sm:right-8 sm:top-7"><ThemeSelector /></div>

        <div className="relative w-full max-w-[470px]">
          <div className="mb-8 px-2 lg:hidden"><Brand /></div>
          <div className="rounded-[1.75rem] border border-line/80 bg-surface/85 p-6 shadow-[var(--shadow-md)] backdrop-blur-2xl sm:p-9 lg:p-10">
            {children}
          </div>
          <p className="mt-5 text-center text-[11px] leading-5 text-subtle">Ambiente de acesso restrito aos usuários autorizados.</p>
        </div>
      </section>
    </main>
  );
}
