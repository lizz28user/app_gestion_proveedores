"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { buscarProducto, verificarPasswordAdmin, type Producto } from "@/lib/catalogo";
import {
  BOTON_PELIGRO,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  CAMPO,
  Encabezado as EncabezadoKit,
  Modal,
} from "@/components/ui/kit";

// Las piezas comunes viven en el kit de diseño; se re-exportan para las vistas existentes.
export {
  AvisoBanner,
  BOTON_PELIGRO,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  CAMPO,
  Chip,
  EstadoBadge,
  Indicador,
  GrillaIndicadores,
  Modal,
  Pagina,
  Panel,
  TABLA,
  TABLA_TD,
  TABLA_TH,
  Vacio,
  useAviso,
} from "@/components/ui/kit";
export type { Aviso } from "@/components/ui/kit";

/** Encabezado de pantalla del módulo Datos maestros. */
export function Encabezado({
  modulo = "Datos maestros",
  ...props
}: {
  titulo: string;
  descripcion: string;
  acciones?: ReactNode;
  meta?: ReactNode;
  modulo?: string;
}) {
  return <EncabezadoKit modulo={modulo} {...props} />;
}

/** Pide la contraseña del Administrador y la verifica en el servidor. */
export function ConfirmarPasswordModal({
  titulo,
  mensaje,
  textoBoton,
  peligro = false,
  onConfirmado,
  onCerrar,
}: {
  titulo: string;
  mensaje: string;
  textoBoton: string;
  peligro?: boolean;
  onConfirmado: () => void;
  onCerrar: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setVerificando(true);
    setError(null);
    const fallo = await verificarPasswordAdmin(password);
    setVerificando(false);
    if (fallo) {
      setError(fallo);
      setPassword("");
      return;
    }
    onConfirmado();
  }

  return (
    <Modal titulo={titulo} onCerrar={onCerrar} ancho="max-w-md">
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-fp-dim">{mensaje}</p>
        <label className="flex flex-col gap-2 text-sm font-semibold text-fp-ink" htmlFor="password-admin">
          Contraseña del Administrador
          <input
            ref={inputRef}
            id="password-admin"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={CAMPO}
            required
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm font-medium text-[#F02615]">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button
            type="submit"
            disabled={verificando || !password}
            className={peligro ? BOTON_PELIGRO : BOTON_PRIMARIO}
          >
            {verificando ? "Verificando…" : textoBoton}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * Campo SKU con validación contra el Catálogo.
 * Muestra si el SKU existe y los datos del producto encontrado.
 */
export function CampoSku({
  id,
  valor,
  onCambio,
  productos,
  catalogoVacio,
  disabled = false,
}: {
  id: string;
  valor: string;
  onCambio: (valor: string, producto: Producto | null) => void;
  productos: Record<string, Producto>;
  catalogoVacio: boolean;
  disabled?: boolean;
}) {
  const producto = buscarProducto(productos, valor);
  const escrito = valor.trim().length > 0;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-fp-ink">
        SKU <span className="text-[#F02615]">*</span>
      </label>
      <input
        id={id}
        value={valor}
        disabled={disabled}
        autoComplete="off"
        inputMode="text"
        placeholder="Ej. 100245"
        onChange={(event) => {
          const nuevo = event.target.value;
          onCambio(nuevo, buscarProducto(productos, nuevo));
        }}
        aria-invalid={escrito && !producto ? true : undefined}
        aria-describedby={`${id}-estado`}
        className={`${CAMPO} font-mono uppercase ${escrito && !producto ? "!border-[#F02615]" : ""} ${producto ? "!border-[#2FBF71]" : ""}`}
      />
      <p id={`${id}-estado`} className="text-xs" aria-live="polite">
        {catalogoVacio ? (
          <span className="font-semibold text-[#c98f00]">
            El catálogo está vacío. El Administrador debe cargarlo antes de registrar.
          </span>
        ) : !escrito ? (
          <span className="text-fp-faint">Escribe el SKU para buscarlo en el catálogo.</span>
        ) : producto ? (
          <span className="font-semibold text-[#1f9d5b]">SKU encontrado en el catálogo.</span>
        ) : (
          <span className="font-semibold text-[#F02615]">
            Este SKU no existe en el catálogo. No se puede registrar.
          </span>
        )}
      </p>
      {producto ? (
        <dl className="grid grid-cols-3 gap-2 rounded-xl border border-fp-line bg-fp-sunken p-3 text-xs">
          <div>
            <dt className="font-bold uppercase tracking-wider text-fp-faint">MP</dt>
            <dd className="mt-0.5 font-semibold text-fp-ink">{producto.mp || "—"}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase tracking-wider text-fp-faint">Unds pallet</dt>
            <dd className="mt-0.5 font-semibold text-fp-ink">{producto.undsPallet || "—"}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase tracking-wider text-fp-faint">Carga Titan</dt>
            <dd className="mt-0.5 font-semibold text-fp-ink">{producto.cargaTitan || "—"}</dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
}

/** Paginación simple para tablas grandes. */
export function usePaginacion<T>(items: T[], porPagina = 50) {
  const [pagina, setPagina] = useState(1);
  const paginas = Math.max(1, Math.ceil(items.length / porPagina));
  useEffect(() => {
    if (pagina > paginas) setPagina(1);
  }, [pagina, paginas]);
  const visibles = items.slice((pagina - 1) * porPagina, pagina * porPagina);
  return { visibles, pagina, paginas, setPagina, total: items.length, porPagina };
}

export function Paginador({
  pagina,
  paginas,
  total,
  porPagina,
  setPagina,
}: {
  pagina: number;
  paginas: number;
  total: number;
  porPagina: number;
  setPagina: (p: number) => void;
}) {
  if (total === 0) return null;
  const desde = (pagina - 1) * porPagina + 1;
  const hasta = Math.min(total, pagina * porPagina);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-fp-line px-4 py-3 text-xs text-fp-dim">
      <p>
        Mostrando {desde.toLocaleString("es-PE")}–{hasta.toLocaleString("es-PE")} de{" "}
        {total.toLocaleString("es-PE")}
      </p>
      {paginas > 1 ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPagina(Math.max(1, pagina - 1))}
            disabled={pagina === 1}
            className="rounded-lg border border-fp-line px-3 py-1.5 font-semibold text-fp-ink disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="tabular-nums">
            {pagina} / {paginas}
          </span>
          <button
            type="button"
            onClick={() => setPagina(Math.min(paginas, pagina + 1))}
            disabled={pagina === paginas}
            className="rounded-lg border border-fp-line px-3 py-1.5 font-semibold text-fp-ink disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function formatearFechaHora(iso: string | null): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return fecha.toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatearFechaCorta(iso: string | null): string {
  if (!iso) return "—";
  const fecha = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return fecha.toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" });
}
