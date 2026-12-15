"use client";

import { useTheme, type ThemePreference } from "@/components/theme/theme-provider";
import { Icon, type IconName } from "@/components/ui/icon";

const themeIcons: Record<ThemePreference, IconName> = {
  light: "sun",
  dark: "moon",
  system: "monitor",
};

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  return (
    <label className="group relative block">
      <span className="sr-only">Tema da interface</span>
      <Icon name={themeIcons[theme]} className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-brand" />
      <select
        value={theme}
        onChange={(event) => setTheme(event.target.value as ThemePreference)}
        className="h-10 w-[112px] appearance-none rounded-xl border border-line bg-surface/75 pl-9 pr-2 text-xs font-semibold text-muted outline-none transition hover:border-brand/30 hover:bg-soft focus:border-brand"
        aria-label="Tema da interface"
        title="Escolher tema da interface"
      >
        <option value="light">Claro</option>
        <option value="dark">Escuro</option>
        <option value="system">Automático</option>
      </select>
    </label>
  );
}
