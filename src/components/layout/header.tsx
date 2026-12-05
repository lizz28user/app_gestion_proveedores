"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSession } from "@/lib/use-session";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { cargarIncidencias } from "@/lib/incidencias-proveedores";
import { puedeAccesarRuta, type Rol } from "@/lib/permissions";

const RUTA_INCIDENCIAS = "/agendamientos/incidencias-de-proveedores";

type HeaderProps = {
  onOpenMobileSidebar: () => void;
  onToggleCollapse: () => void;
  collapsed: boolean;
  mobileOpen: boolean;
};

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Panel general",
    subtitle: "Secciones disponibles",
  },
  "/garita/registro-de-llegada": {
    title: "Registro de llegada",
    subtitle: "Garita · Llegadas del día",
  },
  "/garita/gestion-recepcion": {
    title: "Gestión de recepción",
    subtitle: "Garita · Andenes y descarga",
  },
  "/garita/historico-llegadas": {
    title: "Histórico de llegadas",
    subtitle: "Garita · Consulta de registros",
  },
  "/usuarios": {
    title: "Gestión de usuarios",
    subtitle: "Seguridad · Usuarios y roles",
  },
  "/usuarios/cambiar-password": {
    title: "Cambiar contraseña",
    subtitle: "Seguridad",
  },
  "/agendamientos/dashboard": {
    title: "Dashboard",
    subtitle: "Agendamientos · Resumen de la agenda",
  },
  "/agendamientos/incidencias-de-proveedores": {
    title: "Incidencias de proveedores",
    subtitle: "Agendamientos",
  },
  "/agendamientos/reportes-de-citas": {
    title: "Reportes de citas",
    subtitle: "Agendamientos",
  },
  "/datos-maestros/incidencias": {
    title: "Incidencias",
    subtitle: "Gestión de datos maestros",
  },
  "/datos-maestros/cambio-mp": {
    title: "Cambio MP",
    subtitle: "Gestión de datos maestros",
  },
  "/datos-maestros/catalogo-de-productos": {
    title: "Catálogo de productos",
    subtitle: "Gestión de datos maestros",
  },
};

const DEFAULT_META = {
  title: "Panel general",
  subtitle: "Secciones disponibles",
};

export function Header({
  onOpenMobileSidebar,
  onToggleCollapse,
  collapsed,
  mobileOpen,
}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { usuario } = useSession();
  const [busqueda, setBusqueda] = useState("");
  const [hora, setHora] = useState<string | null>(null);
  const [fechaHoy, setFechaHoy] = useState<string | null>(null);
  const [incidenciasAbiertas, setIncidenciasAbiertas] = useState(0);
  const puedeVerIncidencias = usuario
    ? puedeAccesarRuta(usuario.rol as Rol, RUTA_INCIDENCIAS)
    : false;
  const meta =
    PAGE_META[pathname] ??
    (pathname.startsWith("/garita/gestion-recepcion/")
      ? { title: "Detalle de recepción", subtitle: "Garita · Gestión de recepción" }
      : DEFAULT_META);
  const nombreCompleto = usuario
    ? `${usuario.nombres} ${usuario.apellidos}`.trim()
    : "Usuario";
  const iniciales = usuario
    ? `${usuario.nombres.charAt(0)}${usuario.apellidos.charAt(0)}`.toUpperCase()
    : "?";

  // Reloj del turno (se actualiza cada segundo, solo en el cliente).
  useEffect(() => {
    const formato = new Intl.DateTimeFormat("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const dia = new Date().toLocaleDateString("es-PE", { weekday: "long", day: "2-digit", month: "2-digit" });
    setFechaHoy(dia.charAt(0).toUpperCase() + dia.slice(1));
    const tick = () => setHora(formato.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Conteo de incidencias abiertas (se refresca al navegar entre pantallas).
  useEffect(() => {
    setIncidenciasAbiertas(
      cargarIncidencias().filter((i) => i.estado !== "Resuelta").length,
    );
  }, [pathname]);

  function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const termino = busqueda.trim();
    if (!termino) return;
    router.push(
      `/garita/registro-de-llegada?q=${encodeURIComponent(termino)}`,
    );
  }

  return (
    <header className="barra-fp sticky top-0 z-30 flex h-[60px] shrink-0 items-center gap-3 px-3 text-white sm:px-5 lg:px-6">
      <button
        type="button"
        onClick={onOpenMobileSidebar}
        aria-label="Abrir menú de navegación"
        aria-controls="mobile-sidebar"
        aria-expanded={mobileOpen}
        className={`${BOTON_BLANCO} lg:hidden`}
      >
        <MenuIcon className="size-5" />
      </button>

      <button
        type="button"
        onClick={onToggleCollapse}
        aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
        aria-controls="app-sidebar"
        aria-expanded={!collapsed}
        className={`${BOTON_BLANCO} hidden lg:inline-flex`}
      >
        {collapsed ? (
          <PanelLeftOpenIcon className="size-5" />
        ) : (
          <PanelLeftCloseIcon className="size-5" />
        )}
      </button>

      <Link
        href="/dashboard"
        aria-label="Ir al panel general"
        className="hidden shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:block"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-fp-blanco.svg" alt="Farmacias Peruanas" className="h-[34px] w-auto" />
      </Link>

      <h1 className="min-w-0 flex-1 truncate text-[17px] font-extrabold tracking-[-0.02em] sm:ml-3 sm:text-[19px]">
        {meta.title}
      </h1>

      <form role="search" onSubmit={buscar} className="relative hidden md:block">
        <label htmlFor="global-search" className="sr-only">
          Buscar proveedor, RUC o placa
        </label>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-white/70"
        >
          <SearchIcon className="size-4" />
        </span>
        <input
          id="global-search"
          type="search"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar RUC, proveedor, placa o cita"
          className="campo-barra h-9 w-60 rounded-lg border border-white/25 bg-white/10 pl-9 pr-3 text-sm text-white placeholder:text-white/65 xl:w-72"
        />
      </form>

      <div className="flex items-center gap-2">
        <ThemeSwitcher className="hidden sm:inline-flex" />

        <span className="hidden items-center gap-2 text-xs font-semibold text-white/85 xl:flex">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-white" />
          </span>
          En línea
        </span>

        <span
          className="hidden rounded-lg bg-white/10 px-3 py-1.5 text-[13px] font-bold tabular-nums text-white ring-1 ring-inset ring-white/20 sm:inline-block"
          aria-label="Hora actual"
          title={fechaHoy ?? undefined}
          suppressHydrationWarning
        >
          {hora ?? "--:--:--"}
        </span>

        {puedeVerIncidencias ? (
          <Link
            href={RUTA_INCIDENCIAS}
            aria-label={
              incidenciasAbiertas > 0
                ? `Notificaciones: ${incidenciasAbiertas} incidencia${incidenciasAbiertas === 1 ? "" : "s"} abierta${incidenciasAbiertas === 1 ? "" : "s"}`
                : "Notificaciones: sin incidencias abiertas"
            }
            title={
              incidenciasAbiertas > 0
                ? `${incidenciasAbiertas} incidencia${incidenciasAbiertas === 1 ? "" : "s"} abierta${incidenciasAbiertas === 1 ? "" : "s"}`
                : "Sin incidencias abiertas"
            }
            className={`${BOTON_BLANCO} relative bg-white/10 ring-1 ring-inset ring-white/20`}
          >
            <BellIcon className="size-[18px]" />
            {incidenciasAbiertas > 0 ? (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold leading-[18px] text-[#97091b] shadow-[0_0_0_2px_#97091b]"
              >
                {incidenciasAbiertas > 99 ? "99+" : incidenciasAbiertas}
              </span>
            ) : null}
          </Link>
        ) : null}

        <span
          title={`${nombreCompleto}${usuario ? ` · ${usuario.rol}` : ""}`}
          className="inline-flex size-9 items-center justify-center rounded-full bg-white text-sm font-extrabold text-[#97091b]"
        >
          {iniciales}
        </span>
      </div>
    </header>
  );
}

/** Botón de ícono blanco sobre la franja roja. */
const BOTON_BLANCO =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function PanelLeftCloseIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d="m16 9-3 3 3 3" />
    </svg>
  );
}

function PanelLeftOpenIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d="m13 9 3 3-3 3" />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function BellIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}
