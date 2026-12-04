"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

/**
 * Kit de diseño de SIRA: una sola fuente de medidas y estilos para todas
 * las pantallas (Garita, Agendamientos, Datos maestros y Usuarios).
 *
 * Medidas fijas:
 * - Separación entre bloques de una página: gap-5.
 * - Tarjetas y paneles: rounded-2xl, padding p-5.
 * - Controles (botones, campos, selects): alto h-10, rounded-xl, texto text-sm.
 * - Títulos: página text-2xl/28px · panel text-base · indicador 11px.
 */

// ---------------------------------------------------------------------------
// Clases base
// ---------------------------------------------------------------------------

export const CAMPO =
  "h-10 w-full rounded-xl border border-fp-line-strong bg-fp-surface px-3 text-sm text-fp-ink placeholder:text-fp-faint transition-colors focus-visible:border-[#F02615] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F02615]/15 disabled:opacity-60 aria-invalid:border-[#F02615]";

export const AREA_TEXTO =
  "w-full rounded-xl border border-fp-line-strong bg-fp-surface px-3 py-2.5 text-sm text-fp-ink placeholder:text-fp-faint transition-colors focus-visible:border-[#F02615] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F02615]/15 disabled:opacity-60";

export const ETIQUETA = "flex items-center gap-1.5 text-sm font-semibold text-fp-ink";

const BOTON_BASE =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm transition focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

export const BOTON_PRIMARIO = `${BOTON_BASE} bg-[#F02615] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_24px_-12px_rgba(240,38,21,0.95)] hover:brightness-110 focus-visible:ring-4 focus-visible:ring-[#F02615]/30`;

export const BOTON_SECUNDARIO = `${BOTON_BASE} border border-fp-line-strong bg-fp-surface font-semibold text-fp-ink hover:bg-fp-surface-hover focus-visible:ring-2 focus-visible:ring-ring`;

export const BOTON_PELIGRO = `${BOTON_BASE} border border-[#F02615]/40 bg-[#F02615]/10 font-semibold text-[#F02615] hover:bg-[#F02615]/20 focus-visible:ring-2 focus-visible:ring-[#F02615]/40`;

/** Botón solo con ícono (cerrar, borrar, editar…), mismo alto que los demás. */
export const BOTON_ICONO =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-fp-line bg-fp-surface text-fp-dim transition hover:bg-fp-surface-hover hover:text-fp-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40";

/** Enlace de texto (ver todos, reprocesar…). */
export const ENLACE =
  "inline-flex items-center gap-1.5 text-sm font-semibold text-[#F02615] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F02615]/40 rounded";

/** Botón de filtro o pestaña: rojo cuando está activo. Usar con aria-pressed. */
export function claseFiltro(activo: boolean): string {
  return `${BOTON_BASE} border font-semibold ${
    activo
      ? "border-[#F02615] bg-[#F02615] text-white shadow-[0_8px_20px_-12px_rgba(240,38,21,0.95)]"
      : "border-fp-line-strong bg-fp-surface text-fp-ink hover:bg-fp-surface-hover"
  }`;
}

/** Tabla dentro de un Panel: encabezados y celdas con el mismo ritmo. */
export const TABLA = "w-full border-collapse text-left text-sm";
export const TABLA_TH =
  "whitespace-nowrap border-b border-fp-line px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-fp-faint";
export const TABLA_TD = "border-b border-fp-line px-4 py-3 align-middle text-fp-ink";

// ---------------------------------------------------------------------------
// Estructura de página
// ---------------------------------------------------------------------------

/** Contenedor de toda pantalla: ancho máximo y separación uniforme. */
export function Pagina({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5">{children}</div>;
}

/** Encabezado de pantalla: módulo, título, datos de contexto y acciones. */
export function Encabezado({
  titulo,
  descripcion,
  modulo,
  meta,
  acciones,
}: {
  titulo: ReactNode;
  /** Se conserva para lectores de pantalla; no se muestra. */
  descripcion?: string;
  modulo?: string;
  /** Línea bajo el título (fecha, estado…), en chips. */
  meta?: ReactNode;
  acciones?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {modulo ? <p className="eyebrow">{modulo}</p> : null}
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-fp-ink sm:text-[28px] sm:leading-tight">
          {titulo}
        </h1>
        {descripcion ? <p className="sr-only">{descripcion}</p> : null}
        {meta ? <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div> : null}
      </div>
      {acciones ? <div className="flex flex-wrap items-center gap-2">{acciones}</div> : null}
    </header>
  );
}

type TonoChip = "neutro" | "exito" | "aviso" | "peligro" | "info";

const TONOS_CHIP: Record<TonoChip, string> = {
  neutro: "border-fp-line-strong bg-fp-surface text-fp-dim",
  exito: "border-[#2FBF71]/40 bg-[#2FBF71]/10 text-[#1f9d5b] dark:text-[#5fd99a]",
  aviso: "border-[#FAB701]/45 bg-[#FAB701]/10 text-[#a77a00] dark:text-[#ffcf4d]",
  peligro: "border-[#F02615]/40 bg-[#F02615]/10 text-[#d1200f] dark:text-[#ff6b5e]",
  info: "border-[#4C8DFF]/40 bg-[#4C8DFF]/10 text-[#2f6fd6] dark:text-[#8db6ff]",
};

/** Pastilla para estados y datos de contexto. Mismo alto en toda la app. */
export function Chip({ children, tono = "neutro" }: { children: ReactNode; tono?: TonoChip }) {
  return (
    <span
      className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold tabular-nums ${TONOS_CHIP[tono]}`}
    >
      {children}
    </span>
  );
}

/** Panel de contenido con título opcional. */
export function Panel({
  titulo,
  acciones,
  children,
  className = "",
  sinPadding = false,
  id,
}: {
  titulo?: ReactNode;
  acciones?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Para tablas que van de borde a borde. */
  sinPadding?: boolean;
  id?: string;
}) {
  return (
    <section id={id} className={`glass flex min-w-0 flex-col rounded-2xl ${sinPadding ? "" : "p-5"} ${className}`}>
      {titulo || acciones ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 ${sinPadding ? "border-b border-fp-line px-5 py-4" : "mb-4"}`}
        >
          {titulo ? <h2 className="text-base font-bold tracking-tight text-fp-ink">{titulo}</h2> : <span />}
          {acciones ? <div className="flex flex-wrap items-center gap-2">{acciones}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Barra de filtros: búsqueda, fechas y botones de filtro en una sola franja. */
export function BarraFiltros({ children, etiqueta }: { children: ReactNode; etiqueta?: string }) {
  return (
    <div role={etiqueta ? "group" : undefined} aria-label={etiqueta} className="glass flex flex-wrap items-end gap-3 rounded-2xl p-4">
      {children}
    </div>
  );
}

/** Campo de búsqueda con lupa, del mismo alto que los botones. */
export function Buscador({
  id,
  valor,
  onCambio,
  placeholder = "Buscar",
  etiqueta,
  className = "",
}: {
  id: string;
  valor: string;
  onCambio: (valor: string) => void;
  placeholder?: string;
  etiqueta: string;
  className?: string;
}) {
  return (
    <div className={`relative min-w-[220px] flex-1 ${className}`}>
      <label htmlFor={id} className="sr-only">
        {etiqueta}
      </label>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fp-faint"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        id={id}
        type="search"
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        placeholder={placeholder}
        className={`${CAMPO} pl-9`}
      />
    </div>
  );
}

/** Mensaje centrado cuando un panel o tabla no tiene datos. */
export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-fp-line-strong px-6 py-10 text-center">
      <p className="text-sm font-bold text-fp-ink">{titulo}</p>
      {children ? <div className="max-w-md text-sm text-fp-dim">{children}</div> : null}
    </div>
  );
}

/** Grilla estándar de indicadores: 2 columnas en celular, 4 en escritorio. */
export function GrillaIndicadores({ children, etiqueta }: { children: ReactNode; etiqueta?: string }) {
  return (
    <section aria-label={etiqueta} className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {children}
    </section>
  );
}

/** Tarjeta de indicador (KPI). Mismo tamaño en todas las pantallas. */
export function Indicador({
  etiqueta,
  valor,
  detalle,
  color,
  alerta = false,
  porcentaje,
}: {
  etiqueta: string;
  valor: number | string;
  detalle?: string;
  color: string;
  alerta?: boolean;
  /** Si se indica, dibuja una barra de avance (0–100, se limita a 100). */
  porcentaje?: number;
}) {
  return (
    <div
      className={`glass relative flex min-w-0 flex-col overflow-hidden rounded-2xl p-4 sm:p-5 ${alerta ? "!border-[#FAB701]/55" : ""}`}
      style={{
        backgroundImage: `linear-gradient(135deg, ${color}24 0%, transparent 70%)`,
        boxShadow: `0 22px 40px -22px ${color}70, 0 14px 28px -16px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.08), inset 0 0 0 1px ${color}24`,
      }}
    >
      <p className="flex items-start justify-between gap-2 text-[11px] font-bold uppercase leading-tight tracking-[0.14em] text-fp-dim">
        <span>{etiqueta}</span>
        <span
          aria-hidden="true"
          className="mt-0.5 size-2.5 shrink-0 rotate-45 rounded-[2px]"
          style={{ background: color, boxShadow: `0 0 8px ${color}80` }}
        />
      </p>
      <p className="mt-3 text-[28px] font-extrabold leading-none tracking-tight text-fp-ink tabular-nums sm:text-[34px]">
        {typeof valor === "number" ? valor.toLocaleString("es-PE") : valor}
      </p>
      {detalle ? (
        <p
          className={`mt-2 text-xs tabular-nums ${alerta ? "font-semibold text-[#a77a00] dark:text-[#ffcf4d]" : "text-fp-faint"}`}
        >
          {detalle}
        </p>
      ) : null}
      {porcentaje !== undefined ? (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--fp-track)]"
          role="progressbar"
          aria-label={`${etiqueta}: uso de la capacidad`}
          aria-valuenow={Math.round(porcentaje)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.min(100, Math.max(0, porcentaje))}%`,
              background: alerta ? "#FAB701" : `linear-gradient(90deg, ${color}99, ${color})`,
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Avisos y modal
// ---------------------------------------------------------------------------

export type Aviso = { tipo: "exito" | "error" | "info"; texto: string } | null;

const TONOS_AVISO = {
  exito: "border-[#2FBF71]/35 bg-[#2FBF71]/10",
  error: "border-[#F02615]/40 bg-[#F02615]/10",
  info: "border-[#4C8DFF]/35 bg-[#4C8DFF]/10",
} as const;

export function AvisoBanner({ aviso }: { aviso: Aviso }) {
  if (!aviso) return null;
  return (
    <div
      role={aviso.tipo === "error" ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm font-medium text-fp-ink ${TONOS_AVISO[aviso.tipo]}`}
    >
      {aviso.texto}
    </div>
  );
}

/** Aviso de advertencia destacado (capacidad excedida, fechas distintas…). */
export function Alerta({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-center gap-3 rounded-xl border border-[#FAB701]/50 bg-[#FAB701]/10 px-4 py-3">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 shrink-0 text-[#FAB701]"
        aria-hidden="true"
      >
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
      <div className="text-sm font-semibold text-fp-ink">{children}</div>
    </div>
  );
}

/** Hook para avisos que desaparecen solos. */
export function useAviso(duracion = 5000): [Aviso, (aviso: Aviso) => void] {
  const [aviso, setAviso] = useState<Aviso>(null);
  useEffect(() => {
    if (!aviso) return;
    const id = window.setTimeout(() => setAviso(null), duracion);
    return () => window.clearTimeout(id);
  }, [aviso, duracion]);
  return [aviso, setAviso];
}

export function Modal({
  titulo,
  onCerrar,
  children,
  ancho = "max-w-lg",
  pie,
}: {
  titulo: ReactNode;
  onCerrar: () => void;
  children: ReactNode;
  ancho?: string;
  /** Botones fijos al pie del modal. */
  pie?: ReactNode;
}) {
  const tituloId = useId();
  const dialogoRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const foco = '[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
    const focoPrevio = document.activeElement as HTMLElement | null;

    // Lleva el foco al primer control del diálogo (o al diálogo mismo).
    const contenedor = dialogoRef.current;
    const primerFoco = contenedor?.querySelector<HTMLElement>(foco);
    (primerFoco ?? contenedor)?.focus();

    function teclado(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCerrar();
        return;
      }
      // Atrapa el Tab dentro del diálogo (foco circular).
      if (event.key !== "Tab" || !contenedor) return;
      const enfocables = Array.from(contenedor.querySelectorAll<HTMLElement>(foco)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (enfocables.length === 0) {
        event.preventDefault();
        contenedor.focus();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      if (event.shiftKey && document.activeElement === primero) {
        event.preventDefault();
        ultimo.focus();
      } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener("keydown", teclado);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", teclado);
      document.body.style.overflow = overflow;
      // Devuelve el foco al control que abrió el modal.
      focoPrevio?.focus?.();
    };
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Cerrar"
        onClick={onCerrar}
        className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-sm"
      />
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        className={`glass relative flex max-h-[92vh] w-full ${ancho} flex-col overflow-hidden rounded-t-[20px] !bg-[var(--drawer)] outline-none sm:rounded-[20px]`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-fp-line px-5 py-4">
          <h2 id={tituloId} className="text-lg font-extrabold tracking-tight text-fp-ink">
            {titulo}
          </h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className={BOTON_ICONO}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {pie ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-fp-line px-5 py-4">{pie}</div>
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Estados
// ---------------------------------------------------------------------------

const ESTADO_TONO: Record<string, TonoChip> = {
  Pendiente: "aviso",
  "En Proceso": "info",
  Resuelta: "exito",
  pendiente: "neutro",
  avance: "aviso",
  finalizada: "exito",
  Vigente: "exito",
  Vencida: "peligro",
  "No homologado": "aviso",
  "sin-rechazo": "exito",
  "rechazo-parcial": "aviso",
  "rechazo-total": "peligro",
  activo: "exito",
  inactivo: "neutro",
  Puntual: "exito",
  Tardanza: "aviso",
  Anticipado: "info",
  "En patio": "aviso",
  "En muelle": "info",
  Recibido: "exito",
};

/** Estado como Chip con el color que corresponde. */
export function EstadoBadge({ estado, texto }: { estado: string; texto?: ReactNode }) {
  return <Chip tono={ESTADO_TONO[estado] ?? "neutro"}>{texto ?? estado}</Chip>;
}
