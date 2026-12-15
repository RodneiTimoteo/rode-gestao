export function AuthHeading({ title, description }: { title: string; description: string }) {
  return (
    <header className="mb-8">
      <div className="mb-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.19em] text-brand">
        <span className="h-px w-6 bg-brand/60" />
        Acesso seguro
      </div>
      <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.045em] text-strong sm:text-[2.2rem]">{title}</h1>
      <p className="mt-3 max-w-sm text-sm leading-6 text-muted">{description}</p>
    </header>
  );
}
