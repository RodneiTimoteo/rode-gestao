"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";

type PasswordFieldProps = {
  id?: string;
  label?: string;
  autoComplete?: string;
  minLength?: number;
  describedBy?: string;
  invalid?: boolean;
};

export function PasswordField({ id = "password", label = "Senha", autoComplete = "current-password", minLength, describedBy, invalid = false }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-strong">{label}</label>
      <div className="relative">
        <Icon name="lock" className="pointer-events-none absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-subtle" />
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          required
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className="h-12 w-full rounded-xl border border-line bg-elevated/80 pl-10 pr-12 text-sm text-strong outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-subtle hover:border-brand/35 focus:border-brand focus:bg-elevated focus:ring-4 focus:ring-brand-soft"
          placeholder="••••••••"
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-soft hover:text-strong"
        >
          <Icon name={visible ? "eyeOff" : "eye"} className="size-[17px]" />
        </button>
      </div>
    </div>
  );
}
