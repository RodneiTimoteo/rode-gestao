import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { FeedbackBanner } from "@/features/crm/components/feedback-banner";
import { NoOrganizationState } from "@/features/crm/components/no-organization-state";
import { getCrmContext } from "@/features/crm/server/context";
import { getCrmMembers } from "@/features/crm/server/queries";
import { isUuid } from "@/features/crm/validation";
import {
  approveProposalOptionAction,
  createProposalRevisionAction,
  selectProposalOptionAction,
  transitionProposalAction,
} from "@/features/proposals/actions";
import { AttachmentManager } from "@/features/proposals/components/attachment-manager";
import { ProposalActions } from "@/features/proposals/components/proposal-actions";
import { ProposalHistory } from "@/features/proposals/components/proposal-history";
import { ProposalOptionsComparison } from "@/features/proposals/components/proposal-options-comparison";
import { ProposalStatusBadge } from "@/features/proposals/components/proposal-status-badge";
import { formatCurrency, formatProposalDate } from "@/features/proposals/format";
import { getProposalById } from "@/features/proposals/server/queries";

export const metadata: Metadata = { title: "Detalhes da proposta" };

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="text-xs font-medium text-subtle">{label}</dt><dd className="mt-1 text-sm text-strong">{children || "—"}</dd></div>;
}

export default async function ProposalDetailPage({ params, searchParams }: {
  params: Promise<{ proposalId: string }>;
  searchParams: Promise<{ success?: string | string[] }>;
}) {
  const { proposalId } = await params;
  if (!isUuid(proposalId)) notFound();
  const context = await getCrmContext();
  if (context.status !== "ready") return <NoOrganizationState />;
  const [proposal, members] = await Promise.all([
    getProposalById(context.supabase, context.organization.id, proposalId),
    getCrmMembers(context.supabase, context.organization.id, context.user),
  ]);
  if (!proposal) notFound();
  const query = await searchParams;
  const success = Array.isArray(query.success) ? query.success[0] : query.success;
  const canApprove = context.organization.role === "owner" || context.organization.role === "admin";
  const readOnly = context.organization.role === "viewer";
  const memberNames = Object.fromEntries(members.map((member) => [member.userId, member.displayName]));
  const selectedOption = proposal.options.find((option) => option.id === proposal.selected_option_id) ?? null;
  const { data: linkedProject } = proposal.status === "approved"
    ? await context.supabase.from("projects").select("id").eq("organization_id", context.organization.id).eq("proposal_id", proposal.id).maybeSingle()
    : { data: null };

  return <>
    <Link href="/propostas" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand"><Icon name="arrowLeft" className="size-4" /> Voltar para propostas</Link>
    <FeedbackBanner code={success} />
    <header className="glass-panel mb-6 flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
      <div><div className="flex flex-wrap items-center gap-2"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">{proposal.code} · Revisão {proposal.revision_number}</p><ProposalStatusBadge status={proposal.status} /></div><h1 className="mt-2 text-[26px] font-semibold tracking-[-0.035em] text-strong sm:text-[30px]">{proposal.title}</h1><p className="mt-2 text-sm text-muted">{proposal.clientName}</p></div>
      <div className="flex flex-wrap gap-2">
        {!readOnly && proposal.status === "draft" && <Link href={`/propostas/${proposal.id}/editar`} className="inline-flex h-10 w-fit items-center gap-2 rounded-xl border border-line bg-surface/75 px-4 text-sm font-semibold text-muted transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-px hover:border-brand/30 hover:bg-soft hover:text-brand"><Icon name="edit" className="size-4" /> Editar rascunho</Link>}
        {proposal.status === "approved" && (linkedProject || !readOnly) && <Link href={linkedProject ? `/projetos/${linkedProject.id}` : `/projetos/novo?proposal=${proposal.id}`} className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand shadow-[var(--shadow-sm)] transition-[background-color,transform] duration-200 hover:-translate-y-px hover:bg-brand-strong"><Icon name="projects" className="size-4" /> {linkedProject ? "Abrir projeto" : "Criar projeto"}</Link>}
      </div>
    </header>

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.75fr)]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-line/80 bg-surface p-5 shadow-[var(--shadow-sm)] sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-base font-semibold text-strong">Resumo comercial</h2><p className="mt-1 text-sm text-muted">Valores oficiais calculados pelo PostgreSQL.</p></div>
            {proposal.proposal_format === "simple"
              ? <p className="text-xl font-semibold text-brand">{formatCurrency(proposal.total_amount)}</p>
              : selectedOption
                ? <div className="sm:text-right"><p className="text-xs font-medium text-subtle">Opção selecionada</p><p className="mt-1 text-lg font-semibold text-brand">{selectedOption.name} — {formatCurrency(selectedOption.total_amount)}</p></div>
                : <span className="w-fit rounded-full bg-warning-soft px-3 py-1.5 text-sm font-semibold text-warning">Escolha comercial pendente</span>}
          </div>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Formato">{proposal.proposal_format === "simple" ? "Proposta simples" : "Opções comerciais"}</Detail>
            <Detail label="Cliente"><Link className="font-semibold text-brand hover:underline" href={`/clientes/${proposal.client_id}`}>{proposal.clientName}</Link></Detail>
            <Detail label="Oportunidade">{proposal.opportunity?.title}</Detail>
            <Detail label="Validade">{formatProposalDate(proposal.valid_until)}</Detail>
            <Detail label="Criada em">{formatProposalDate(proposal.created_at, true)}</Detail>
            <Detail label="Enviada em">{formatProposalDate(proposal.sent_at, true)}</Detail>
            <Detail label="Aprovada em">{formatProposalDate(proposal.approved_at, true)}</Detail>
            <Detail label="Rejeitada em">{formatProposalDate(proposal.rejected_at, true)}</Detail>
            <Detail label="Prazo de execução">{proposal.execution_deadline}</Detail>
            <Detail label="Condições de pagamento">{proposal.payment_terms}</Detail>
          </dl>
          {proposal.rejection_reason && <div className="mt-5 rounded-xl bg-danger-soft p-4 text-sm text-danger"><strong>Motivo da rejeição:</strong> {proposal.rejection_reason}</div>}
          {proposal.notes && <div className="mt-5 border-t border-line pt-5"><p className="text-xs font-medium text-subtle">Observações</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{proposal.notes}</p></div>}
        </section>

        {proposal.proposal_format === "simple" ? <section className="rounded-2xl border border-line/80 bg-surface p-5 shadow-[var(--shadow-sm)] sm:p-6"><h2 className="text-base font-semibold text-strong">Itens</h2><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b border-line bg-soft/55 text-xs text-subtle"><tr><th className="px-2 pb-3 pt-2">Descrição</th><th className="px-2 pb-3 pt-2 text-right">Qtd.</th><th className="px-2 pb-3 pt-2 text-right">Unitário</th><th className="px-2 pb-3 pt-2 text-right">Desconto</th><th className="px-2 pb-3 pt-2 text-right">Total</th></tr></thead><tbody className="divide-y divide-line">{proposal.items.map((item) => <tr key={item.id} className="transition-colors hover:bg-soft/35"><td className="px-2 py-3"><p className="font-semibold text-strong">{item.service_name_snapshot}</p><p className="mt-1 text-muted">{item.description}</p></td><td className="px-2 py-3 text-right tabular-nums text-muted">{Number(item.quantity).toLocaleString("pt-BR")}</td><td className="px-2 py-3 text-right tabular-nums text-muted">{formatCurrency(item.unit_price)}</td><td className="px-2 py-3 text-right tabular-nums text-muted">{formatCurrency(item.discount_amount)}</td><td className="px-2 py-3 text-right font-semibold tabular-nums text-strong">{formatCurrency(item.line_total)}</td></tr>)}</tbody><tfoot><tr className="border-t border-line"><td colSpan={4} className="pt-4 text-right font-semibold text-strong">Total</td><td className="pt-4 text-right text-base font-semibold tabular-nums text-brand">{formatCurrency(proposal.total_amount)}</td></tr></tfoot></table></div></section>
          : <ProposalOptionsComparison
              options={proposal.options}
              commonItems={proposal.items}
              selectedOptionId={proposal.selected_option_id}
              status={proposal.status}
              canApprove={canApprove}
              readOnly={readOnly}
              selectAction={selectProposalOptionAction.bind(null, proposal.id)}
              approveAction={approveProposalOptionAction.bind(null, proposal.id)}
            />}

        <section className="rounded-2xl border border-line/80 bg-surface p-5 shadow-[var(--shadow-sm)] sm:p-6"><h2 className="text-base font-semibold text-strong">Documentos PDF</h2><p className="mb-5 mt-1 text-sm text-muted">Arquivos privados, versionados e acessíveis por link temporário. O documento comercial deve refletir o formato e a opção selecionada desta revisão.</p><AttachmentManager proposalId={proposal.id} attachments={proposal.attachments} authorNames={memberNames} currentUserId={context.user.id} role={context.organization.role} /></section>
      </div>

      <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
        {!readOnly && <section className="rounded-2xl border border-line/80 bg-surface p-5 shadow-[var(--shadow-sm)]"><h2 className="text-base font-semibold text-strong">Ações comerciais</h2><p className="mb-4 mt-1 text-sm text-muted">As transições são validadas novamente no servidor e no banco.</p><ProposalActions status={proposal.status} canApprove={canApprove} allowDirectApproval={proposal.proposal_format === "simple"} transition={transitionProposalAction.bind(null, proposal.id)} revision={createProposalRevisionAction.bind(null, proposal.id)} />{proposal.proposal_format === "simple" && !canApprove && ["sent", "negotiating"].includes(proposal.status) && <p className="mt-3 text-xs text-subtle">A aprovação é exclusiva de owner e admin.</p>}{proposal.proposal_format === "options" && ["sent", "negotiating"].includes(proposal.status) && <p className="mt-3 text-xs text-subtle">Seleção e aprovação ficam disponíveis nos cartões das alternativas.</p>}</section>}
        <section className="rounded-2xl border border-line/80 bg-surface p-5 shadow-[var(--shadow-sm)]"><h2 className="text-base font-semibold text-strong">Histórico</h2><div className="mt-5"><ProposalHistory events={proposal.events} actorNames={memberNames} /></div></section>
      </aside>
    </div>
  </>;
}
