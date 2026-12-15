import Image from "next/image";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[14px] border border-brand/25 bg-[#171715] shadow-[0_9px_22px_rgb(20_16_8/0.2)]">
        <span aria-hidden="true" className="absolute inset-x-1 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent" />
        <Image src="/brand/rode-symbol.png" alt="" width={58} height={39} className="h-7 w-11 object-contain" priority />
      </div>
      {!compact && (
        <div className="min-w-0 leading-none">
          <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-strong">RODE Gestão</p>
          <p className="mt-1.5 truncate text-[9px] font-semibold uppercase tracking-[0.2em] text-brand">Soluções inteligentes</p>
        </div>
      )}
    </div>
  );
}
