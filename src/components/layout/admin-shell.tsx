"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Brand } from "@/components/layout/brand";
import { Icon } from "@/components/ui/icon";
import { ThemeSelector } from "@/components/theme/theme-selector";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { allNavigation, primaryNavigation, secondaryNavigation, viewerPrimaryNavigation, viewerSecondaryNavigation } from "@/config/navigation";
import type { NavigationItem } from "@/types/navigation";

type UserProfile = { displayName: string; email: string };

const SIDEBAR_PREFERENCE_KEY = "rode-sidebar-collapsed";
const SIDEBAR_PREFERENCE_EVENT = "rode-sidebar-preference-change";
const DRAWER_ID = "navegacao-mobile";
const DESKTOP_SIDEBAR_ID = "navegacao-desktop";
let sidebarMemoryPreference = true;

function readSidebarPreference() {
  if (typeof window === "undefined") return true;
  try {
    const savedPreference = window.localStorage.getItem(SIDEBAR_PREFERENCE_KEY);
    if (savedPreference === "true" || savedPreference === "false") return savedPreference === "true";
  } catch {
    // O estado em memória mantém o controle funcional quando o storage está indisponível.
  }
  return sidebarMemoryPreference;
}

function subscribeSidebarPreference(onStoreChange: () => void) {
  function handleStorage(event: StorageEvent) {
    if (event.key === SIDEBAR_PREFERENCE_KEY) onStoreChange();
  }
  window.addEventListener("storage", handleStorage);
  window.addEventListener(SIDEBAR_PREFERENCE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SIDEBAR_PREFERENCE_EVENT, onStoreChange);
  };
}

function useSidebarPreference() {
  const collapsed = useSyncExternalStore(subscribeSidebarPreference, readSidebarPreference, () => true);
  const setCollapsed = useCallback((value: boolean) => {
    sidebarMemoryPreference = value;
    try {
      window.localStorage.setItem(SIDEBAR_PREFERENCE_KEY, String(value));
    } catch {
      // A preferência é apenas uma melhoria de experiência; a navegação continua funcional sem storage.
    }
    window.dispatchEvent(new Event(SIDEBAR_PREFERENCE_EVENT));
  }, []);
  return [collapsed, setCollapsed] as const;
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function NavLink({ item, compact, active, onNavigate }: { item: NavigationItem; compact: boolean; active: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={compact ? item.label : undefined}
      title={compact ? item.label : undefined}
      className={`group relative flex min-h-11 items-center rounded-[14px] border text-sm font-medium transition-[color,background-color,border-color,transform,box-shadow] duration-200 ${compact ? "justify-center px-2" : "gap-3 px-3"} ${active ? "border-brand/20 bg-brand-soft/80 text-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.38),0_8px_20px_rgb(111_77_19/0.08)]" : "border-transparent text-muted hover:border-line/80 hover:bg-soft/70 hover:text-strong"}`}
    >
      <span aria-hidden="true" className={`absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand transition-opacity ${active && !compact ? "opacity-100" : "opacity-0"}`} />
      <Icon name={item.icon} className="shell-nav-icon size-[18px] shrink-0" />
      <span className={compact ? "sr-only" : "truncate"}>{item.label}</span>
      {compact && <span aria-hidden="true" className="pointer-events-none absolute left-[calc(100%+0.7rem)] z-50 whitespace-nowrap rounded-xl border border-line bg-elevated px-3 py-2 text-xs font-semibold text-strong opacity-0 shadow-[var(--shadow-md)] transition duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">{item.label}</span>}
    </Link>
  );
}

function NavigationGroup({ label, items, compact, pathname, onNavigate }: { label: string; items: NavigationItem[]; compact: boolean; pathname: string; onNavigate?: () => void }) {
  return (
    <div>
      <p className={`mb-1.5 px-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-subtle ${compact ? "sr-only" : ""}`}>{label}</p>
      <div className="space-y-1">
        {items.map((item) => <NavLink key={item.href} item={item} compact={compact} active={pathname === item.href || pathname.startsWith(`${item.href}/`)} onNavigate={onNavigate} />)}
      </div>
    </div>
  );
}

function SidebarContent({ compact, user, pathname, primaryItems, secondaryItems, onNavigate }: { compact: boolean; user: UserProfile; pathname: string; primaryItems: NavigationItem[]; secondaryItems: NavigationItem[]; onNavigate?: () => void }) {
  return (
    <>
      <div className={`flex h-[68px] shrink-0 items-center ${compact ? "justify-center px-2" : "px-4"}`}>
        <Link href="/dashboard" aria-label="Ir para o Dashboard" onClick={onNavigate} className="rounded-2xl"><Brand compact={compact} /></Link>
      </div>
      <nav aria-label="Navegação principal" className="flex flex-1 flex-col gap-5 overflow-y-auto px-2.5 py-2.5 lg:overflow-visible">
        <NavigationGroup label="Operação" items={primaryItems} compact={compact} pathname={pathname} onNavigate={onNavigate} />
      </nav>
      <div className="shrink-0 border-t border-line/70 p-2.5">
        {secondaryItems.length > 0 && <NavigationGroup label="Conta" items={secondaryItems} compact={compact} pathname={pathname} onNavigate={onNavigate} />}
        <div className={`group relative mt-2.5 flex items-center rounded-[14px] border border-line/80 bg-soft/45 ${compact ? "justify-center p-1.5" : "gap-2.5 p-2.5"}`}>
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-xs font-semibold text-on-brand shadow-sm">{getInitials(user.displayName)}</div>
          {!compact && <div className="min-w-0"><p className="truncate text-xs font-semibold text-strong">{user.displayName}</p><p className="mt-0.5 truncate text-[11px] text-subtle">{user.email}</p></div>}
          {compact && <span aria-hidden="true" className="pointer-events-none absolute left-[calc(100%+0.7rem)] z-50 w-max max-w-56 rounded-xl border border-line bg-elevated px-3 py-2 opacity-0 shadow-[var(--shadow-md)] transition group-hover:opacity-100"><span className="block text-xs font-semibold text-strong">{user.displayName}</span><span className="mt-0.5 block text-[11px] text-subtle">{user.email}</span></span>}
        </div>
        <LogoutButton compact={compact} />
      </div>
    </>
  );
}

export function AdminShell({ children, user, organizationName, readOnly }: { children: React.ReactNode; user: UserProfile; organizationName: string; readOnly: boolean }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useSidebarPreference();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileClosing, setMobileClosing] = useState(false);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<number>(undefined);
  const mobileClosingRef = useRef(false);
  const currentPage = allNavigation.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.label ?? "RODE Gestão";
  const primaryItems = readOnly ? viewerPrimaryNavigation : primaryNavigation;
  const secondaryItems = readOnly ? viewerSecondaryNavigation : secondaryNavigation;

  const openMobileMenu = useCallback(() => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    mobileClosingRef.current = false;
    setMobileClosing(false);
    setMobileOpen(true);
  }, []);

  const closeMobileMenu = useCallback(() => {
    if (mobileClosingRef.current) return;
    mobileClosingRef.current = true;
    setMobileClosing(true);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closeTimerRef.current = window.setTimeout(() => {
      setMobileOpen(false);
      setMobileClosing(false);
      mobileClosingRef.current = false;
    }, reduceMotion ? 0 : 180);
  }, []);

  useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    const desktopMedia = window.matchMedia("(min-width: 1024px)");
    function handleDesktopChange(event: MediaQueryListEvent) {
      if (!event.matches) return;
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      mobileClosingRef.current = false;
      setMobileClosing(false);
      setMobileOpen(false);
    }
    desktopMedia.addEventListener("change", handleDesktopChange);
    return () => desktopMedia.removeEventListener("change", handleDesktopChange);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const trigger = mobileTriggerRef.current;
    document.body.style.overflow = "hidden";
    const focusFrame = window.requestAnimationFrame(() => mobileCloseRef.current?.focus());

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileMenu();
        return;
      }
      if (event.key !== "Tab") return;
      const drawer = mobileDrawerRef.current;
      if (!drawer) return;
      const focusable = Array.from(drawer.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((element) => element.getAttribute("aria-hidden") !== "true");
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.requestAnimationFrame(() => trigger?.focus());
    };
  }, [closeMobileMenu, mobileOpen]);

  return (
    <div className="admin-atmosphere min-h-screen">
      <a href="#conteudo-principal" className="fixed left-4 top-3 z-[80] -translate-y-24 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand shadow-[var(--shadow-md)] transition-transform focus:translate-y-0">Pular para o conteúdo</a>
      <aside id={DESKTOP_SIDEBAR_ID} className={`glass-navigation fixed inset-y-[18px] left-[18px] z-40 hidden flex-col overflow-visible rounded-[24px] transition-[width] duration-300 lg:flex ${collapsed ? "w-[68px]" : "w-[248px]"}`}>
        <SidebarContent compact={collapsed} user={user} pathname={pathname} primaryItems={primaryItems} secondaryItems={secondaryItems} />
        <button type="button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"} aria-expanded={!collapsed} aria-controls={DESKTOP_SIDEBAR_ID} className="group absolute -right-3.5 top-[80px] grid size-8 place-items-center rounded-full border border-line bg-elevated text-muted shadow-[var(--shadow-sm)] transition hover:scale-105 hover:border-brand/35 hover:text-brand">
          <Icon name="panel" className={`size-3.5 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`} />
          <span aria-hidden="true" className="pointer-events-none absolute left-[calc(100%+0.6rem)] w-max rounded-lg border border-line bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-strong opacity-0 shadow-[var(--shadow-sm)] transition group-hover:opacity-100 group-focus-visible:opacity-100">{collapsed ? "Expandir" : "Recolher"}</span>
        </button>
      </aside>

      {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden">
        <button type="button" className={`${mobileClosing ? "overlay-exit" : "overlay-enter"} absolute inset-0 bg-[#090a08]/60 backdrop-blur-[3px]`} aria-label="Fechar menu" onClick={closeMobileMenu} />
        <aside ref={mobileDrawerRef} id={DRAWER_ID} role="dialog" aria-modal="true" aria-label="Menu principal" className={`glass-panel-strong ${mobileClosing ? "drawer-exit" : "drawer-enter"} relative m-3 flex h-[calc(100%-1.5rem)] w-[min(88vw,312px)] flex-col rounded-[24px]`}>
          <button ref={mobileCloseRef} type="button" onClick={closeMobileMenu} className="absolute right-3 top-3.5 z-10 grid size-10 place-items-center rounded-xl text-muted transition hover:bg-soft hover:text-strong" aria-label="Fechar menu lateral"><Icon name="close" className="size-5" /></button>
          <SidebarContent compact={false} user={user} pathname={pathname} primaryItems={primaryItems} secondaryItems={secondaryItems} onNavigate={closeMobileMenu} />
        </aside>
      </div>}

      <div className={`min-h-screen transition-[padding] duration-300 ${collapsed ? "lg:pl-[100px]" : "lg:pl-[280px]"}`}>
        <header className="glass-panel shell-header sticky top-3 z-30 mx-3 flex min-h-[60px] items-center justify-between rounded-[20px] px-3 sm:mx-5 sm:px-4 lg:mx-6 lg:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <button ref={mobileTriggerRef} type="button" onClick={openMobileMenu} className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-surface/80 text-muted transition hover:border-brand/30 hover:text-brand lg:hidden" aria-label="Abrir menu lateral" aria-expanded={mobileOpen} aria-controls={DRAWER_ID}><Icon name="menu" className="size-5" /></button>
            <div className="min-w-0"><p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-brand sm:text-[10px]">Área de gestão</p><p className="mt-0.5 truncate text-sm font-semibold tracking-[-0.01em] text-strong sm:text-[15px]">{currentPage}</p></div>
          </div>
          <div className="ml-3 flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden max-w-56 items-center gap-2 rounded-[14px] border border-line/80 bg-surface/58 px-2.5 py-1.5 md:flex" title={`Organização ativa: ${organizationName}`}><span className="grid size-7 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand"><Icon name="building" className="size-3.5" /></span><div className="min-w-0"><p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-subtle">Organização ativa</p><p className="truncate text-[11px] font-semibold text-strong">{organizationName}</p></div></div>
            <ThemeSelector />
            <div className="hidden size-9 place-items-center rounded-[13px] bg-brand text-[11px] font-semibold text-on-brand shadow-[var(--shadow-sm)] sm:grid" aria-label={`Perfil de ${user.displayName}`} title={user.displayName}>{getInitials(user.displayName)}</div>
          </div>
        </header>
        <main id="conteudo-principal" className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-6 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
          {readOnly && <p role="status" className="mb-4 w-fit rounded-full border border-brand/20 bg-brand-soft/65 px-3 py-1.5 text-xs font-semibold text-brand">Modo demonstração — somente leitura</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
