export default function DashboardLoading() {
  return (
    <div className="space-y-4 sm:space-y-5" aria-label="Carregando dashboard" aria-busy="true">
      <div className="h-52 animate-pulse rounded-[26px] border border-line bg-surface/75 sm:h-40 lg:h-36" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-36 animate-pulse rounded-[20px] border border-line bg-surface/75" />)}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-[24px] border border-line bg-surface/75" />
        <div className="h-72 animate-pulse rounded-[24px] border border-line bg-surface/75" />
      </div>
      <span className="sr-only">Carregando indicadores reais da operação.</span>
    </div>
  );
}
