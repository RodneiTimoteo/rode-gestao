import type { ReactNode } from "react";

export const inputClassName = "h-11 w-full rounded-xl border border-line/90 bg-elevated px-3 text-sm text-strong shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-subtle hover:border-brand/35 focus:border-brand focus:ring-4 focus:ring-brand-soft disabled:cursor-not-allowed disabled:bg-soft disabled:text-disabled";
export const textareaClassName = "min-h-28 w-full resize-y rounded-xl border border-line/90 bg-elevated px-3 py-2.5 text-sm leading-6 text-strong shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-subtle hover:border-brand/35 focus:border-brand focus:ring-4 focus:ring-brand-soft disabled:cursor-not-allowed disabled:bg-soft disabled:text-disabled";

export function Field({ label, htmlFor, error, hint, children }: { label: string; htmlFor: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-strong">{label}</label>
      {children}
      {error ? <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-danger"><span aria-hidden="true">•</span>{error}</p> : hint ? <p id={`${htmlFor}-hint`} className="mt-1.5 text-xs leading-5 text-subtle">{hint}</p> : null}
    </div>
  );
}

export function FormMessage({ status, message }: { status: "idle" | "success" | "error"; message: string }) {
  if (!message) return null;
  return <p role={status === "error" ? "alert" : "status"} aria-live="polite" className={`rounded-xl border px-4 py-3 text-sm leading-6 ${status === "error" ? "border-danger/20 bg-danger-soft text-danger" : "border-positive/20 bg-positive-soft text-positive"}`}>{message}</p>;
}
