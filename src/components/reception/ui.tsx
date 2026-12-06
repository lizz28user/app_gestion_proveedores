"use client";

import type { ReactNode } from "react";
import {
  AREA_TEXTO,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  CAMPO,
  ETIQUETA,
  EstadoBadge,
} from "@/components/ui/kit";

// Piezas de formulario de Garita, con las mismas medidas que el resto de SIRA.
const requiredLabel = <span className="text-[#F02615]">*</span>;

export function ReceptionInput({
  id,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required = false,
  className = CAMPO,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={ETIQUETA}>
        {label}
        {required && requiredLabel}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={className}
      />
    </div>
  );
}

export function ReceptionSelect({
  id,
  label,
  value,
  onChange,
  options,
  required = false,
  className = CAMPO,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  options: { value: string; label: string }[];
  required?: boolean;
  className?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={ETIQUETA}>
        {label}
        {required && requiredLabel}
      </label>
      <select id={id} value={value} onChange={onChange} className={className}>
        <option value="">Seleccionar</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ReceptionTextarea({
  id,
  label,
  value,
  onChange,
  required = false,
  rows = 3,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  required?: boolean;
  rows?: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={ETIQUETA}>
        {label}
        {required && requiredLabel}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={onChange}
        placeholder="Describe lo ocurrido…"
        rows={rows}
        className={AREA_TEXTO}
      />
    </div>
  );
}

export function ReceptionButton({
  children,
  onClick,
  variant = "secondary",
  disabled = false,
  loading = false,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "outline";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const estilo = variant === "primary" ? BOTON_PRIMARIO : BOTON_SECUNDARIO;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading || !onClick}
      className={`${estilo} ${className}`}
    >
      {loading ? (
        <>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4 animate-spin"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 11-6.24 1.55L18 10.28" />
          </svg>
          Guardando…
        </>
      ) : (
        children
      )}
    </button>
  );
}

const ICONOS: Record<string, string> = {
  avance: "↻",
  finalizada: "✓",
  pendiente: "○",
  Vigente: "✓",
  Vencida: "✕",
  "No homologado": "○",
};

export function ReceptionBadge({
  status,
}: {
  status: string;
  type?: "status" | "homologacion" | "resultado";
}) {
  const icono = ICONOS[status];
  return (
    <EstadoBadge
      estado={status}
      texto={
        <>
          {icono ? <span aria-hidden="true">{icono}</span> : null}
          {status}
        </>
      }
    />
  );
}

export function SectionHeader({ number, title }: { number: number; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="inline-flex size-6 items-center justify-center rounded-lg bg-[#F02615]/15 text-xs font-extrabold text-[#F02615]"
      >
        {number > 0 ? number : "i"}
      </span>
      <h2 className="text-base font-bold tracking-tight text-fp-ink">{title}</h2>
    </div>
  );
}

const TONO_VARIANTE = {
  emerald: "Vigente",
  red: "Vencida",
  amber: "No homologado",
  default: "",
} as const;

export function ReadOnlyField({
  label,
  value,
  badgeVariant,
}: {
  label: string;
  value: string;
  badgeVariant?: "emerald" | "red" | "amber" | "default";
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-fp-faint">{label}</span>
      <div className="flex items-center gap-2">
        <EstadoBadge estado={TONO_VARIANTE[badgeVariant ?? "default"]} texto={value} />
      </div>
    </div>
  );
}
