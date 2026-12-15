"use client";

import { useEffect, useId, useRef } from "react";
import { Icon } from "@/components/ui/icon";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ open, title, description, confirmLabel, danger = false, onConfirm, onCancel }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-modal="true"
      onCancel={(event) => { event.preventDefault(); onCancel(); }}
      className="glass-panel-strong m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-[24px] p-0 text-strong shadow-[var(--shadow-lg)] backdrop:bg-strong/30 backdrop:backdrop-blur-sm"
    >
      <div className="relative p-5 sm:p-6">
        <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${danger ? "bg-danger" : "bg-brand"}`} />
        <button type="button" onClick={onCancel} className="absolute right-4 top-4 grid size-9 place-items-center rounded-xl border border-line/80 bg-surface/65 text-muted transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:bg-soft hover:text-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-soft" aria-label="Fechar diálogo">
          <Icon name="close" className="size-4" />
        </button>
        <div className={`grid size-11 place-items-center rounded-2xl border shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] ${danger ? "border-danger/20 bg-danger-soft text-danger" : "border-brand/20 bg-brand-soft text-brand"}`}>
          <Icon name={danger ? "close" : "check"} className="size-5" />
        </div>
        <h2 id={titleId} className="mt-4 pr-9 text-xl font-semibold tracking-[-0.03em]">{title}</h2>
        <p id={descriptionId} className="mt-2.5 text-sm leading-6 text-muted">{description}</p>
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button type="button" autoFocus onClick={onCancel} className="min-h-11 rounded-xl border border-line bg-surface/75 px-4 text-sm font-semibold text-muted transition-[background-color,border-color,color] duration-200 hover:border-brand/30 hover:bg-soft hover:text-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-soft">Voltar</button>
          <button type="button" onClick={onConfirm} className={`min-h-11 rounded-xl px-4 text-sm font-semibold shadow-sm transition-[background-color,opacity,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-soft ${danger ? "bg-danger text-on-danger hover:opacity-90" : "bg-brand text-on-brand hover:bg-brand-strong"}`}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}
