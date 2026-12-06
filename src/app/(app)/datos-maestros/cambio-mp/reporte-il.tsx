"use client";

import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import * as XLSX from "xlsx";
import { leerHojaExcel } from "@/lib/catalogo";
import type { CambioMp } from "@/lib/cambios-mp";
import {
  ARCHIVOS_WMS,
  baseDesdeFilas,
  type OrigenBase,
  ENCABEZADO_CORTE,
  ENCABEZADO_LPN,
  UMBRAL_IL,
  coincidenciaMp,
  cruzarCorte,
  decodificar,
  filaCorteATabla,
  filaLpnATabla,
  historico,
  leerCsvWms,
  stockPorSede,
  type ArchivosWmsParcial,
  type ClaveArchivo,
  type Corte,
  type EstadoIl,
  type FilaLpn,
  type Periodo,
  type SolicitudBase,
} from "@/lib/seguimiento-mp";
import type { PermisosPantalla } from "@/lib/use-permisos";
import { todayIso } from "@/lib/utils";
import {
  BOTON_PELIGRO,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  CAMPO,
  Modal,
  formatearFechaCorta,
  type Aviso,
} from "@/components/datos-maestros/ui";
import { CheckIcon, DownloadIcon, PlusIcon, TrashIcon } from "@/components/icons";

const ROJO = "#F02615";
const ROJO_MEDIO = "#B32515";
const ROJO_OSCURO = "#8B0000";
const AMBAR = "#FAB701";
const GRIS = "#76797B";

const PERIODOS: { valor: Periodo; etiqueta: string }[] = [
  { valor: "dia", etiqueta: "Día" },
  { valor: "semana", etiqueta: "Semana" },
  { valor: "mes", etiqueta: "Mes" },
  { valor: "anio", etiqueta: "Año" },
];

/** Cambios del registro que siguen pendientes (Procedió = No), uno por SKU: el más reciente. */
export function pendientesDelRegistro(lista: CambioMp[]): SolicitudBase[] {
  const porSku = new Map<string, CambioMp>();
  for (const c of [...lista].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id))) {
    if (c.procedio === "No") porSku.set(c.sku, c);
    else porSku.delete(c.sku);
  }
  return [...porSku.values()].map((c) => ({
    codigo: c.sku,
    descripcion: c.descripcion,
    mpNuevo: c.mpNuevo,
    enProceso: c.estado.toUpperCase(),
  }));
}

/**
 * Reporte IL del día: resultado del corte elegido sobre los cambios pendientes.
 * La tabla de detalle es el propio registro de cambios (ver cambio-mp-view).
 */
export function ReporteIl({
  lista,
  cortes,
  corte,
  onElegirCorte,
  permisos,
  onGuardarCortes,
  onMarcarProcedidos,
  setAviso,
}: {
  lista: CambioMp[];
  cortes: Corte[];
  corte: Corte | null;
  onElegirCorte: (fecha: string) => void;
  permisos: PermisosPantalla;
  onGuardarCortes: (cortes: Corte[]) => boolean;
  onMarcarProcedidos: (skus: Set<string>) => number;
  setAviso: (aviso: Aviso) => void;
}) {
  const [periodo, setPeriodo] = useState<Periodo>("semana");
  const [cargando, setCargando] = useState(false);
  const fechas = useMemo(() => cortes.map((c) => c.fecha).sort().reverse(), [cortes]);
  const pendientes = useMemo(() => pendientesDelRegistro(lista), [lista]);

  const datos = useMemo(() => {
    if (!corte) return null;
    const unicos = new Map(corte.filas.map((f) => [f.codigo, f]));
    const sedes = [0, 0, 0];
    const bloqueo = [0, 0, 0];
    for (const f of unicos.values()) {
      stockPorSede(f.stock).forEach((v, i) => (sedes[i] += v));
      bloqueo[0] += f.stock[0] + f.stock[4] + f.stock[6];
      bloqueo[1] += f.stock[1] + f.stock[5] + f.stock[7];
      bloqueo[2] += f.stock[3];
    }
    const coincidencias = { Coincide: 0, Diferente: 0, "Sin dato WMS": 0 };
    for (const f of corte.filas) coincidencias[coincidenciaMp(f)]++;
    return {
      total: corte.filas.length,
      proceder: corte.filas.filter((f) => f.il === "Proceder").length,
      sedes,
      bloqueo,
      coincidencias,
    };
  }, [corte]);

  // SKU que salieron "Proceder" y siguen pendientes en el registro.
  const porMarcar = useMemo(() => {
    if (!corte) return new Set<string>();
    const abiertos = new Set(lista.filter((c) => c.procedio === "No").map((c) => c.sku));
    return new Set(corte.filas.filter((f) => f.il === "Proceder" && abiertos.has(f.codigo)).map((f) => f.codigo));
  }, [corte, lista]);

  const hist = useMemo(() => (corte ? historico(cortes, corte.fecha, periodo) : []), [cortes, corte, periodo]);
  const esHoy = corte?.fecha === todayIso();

  function exportar() {
    if (!corte) return;
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([ENCABEZADO_CORTE, ...corte.filas.map(filaCorteATabla)]), "Cambio de MP");
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([ENCABEZADO_LPN, ...corte.detalle.map(filaLpnATabla)]), "Detalle");
    XLSX.writeFile(libro, `Reporte_IL_${corte.fecha}.xlsx`);
  }

  function marcar() {
    if (!permisos.editar || porMarcar.size === 0) return;
    if (!window.confirm(`Se marcarán ${porMarcar.size} cambio(s) como "Procedió = Sí" (estado Resuelta) y saldrán de pendientes. ¿Continuar?`)) return;
    const n = onMarcarProcedidos(porMarcar);
    if (n > 0) setAviso({ tipo: "exito", texto: `${n} cambio(s) MP marcados como procedidos.` });
  }

  function eliminar() {
    if (!corte || !permisos.eliminar) return;
    if (!window.confirm(`¿Eliminar el corte del ${formatearFechaCorta(corte.fecha)}? No se puede deshacer.`)) return;
    if (onGuardarCortes(cortes.filter((c) => c.fecha !== corte.fecha))) setAviso({ tipo: "exito", texto: "Corte eliminado." });
  }

  return (
    <section aria-label="Reporte IL del día" className="flex flex-col gap-4">
      {/* Cabecera del reporte */}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-fp-ink">
          <span aria-hidden="true" className="size-2.5 rotate-45 rounded-[2px] bg-[#F02615]" />
          Reporte IL {esHoy ? "del día" : ""}
        </h2>
        {fechas.length > 0 ? (
          <select
            value={corte?.fecha ?? ""}
            onChange={(event) => onElegirCorte(event.target.value)}
            aria-label="Corte"
            className={`${CAMPO} !h-9 !w-auto font-bold`}
          >
            {fechas.map((f) => (
              <option key={f} value={f}>
                Corte {formatearFechaCorta(f)}
              </option>
            ))}
          </select>
        ) : null}
        {corte && !esHoy ? (
          <span className="rounded-full bg-[#FAB701]/18 px-2.5 py-1 text-[11px] font-bold text-[#b07d00]">
            No es el corte de hoy
          </span>
        ) : null}
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {permisos.editar && corte ? (
            <button type="button" onClick={marcar} disabled={porMarcar.size === 0} className={BOTON_SECUNDARIO}>
              <CheckIcon className="size-4" />
              Marcar procedidos{porMarcar.size ? ` (${porMarcar.size})` : ""}
            </button>
          ) : null}
          <button type="button" onClick={exportar} disabled={!corte} className={BOTON_SECUNDARIO}>
            <DownloadIcon className="size-4" />
            Excel del reporte
          </button>
          {permisos.eliminar && corte ? (
            <button type="button" onClick={eliminar} aria-label="Eliminar corte" title="Eliminar corte" className={BOTON_PELIGRO}>
              <TrashIcon className="size-4" />
            </button>
          ) : null}
          {permisos.crear ? (
            <button type="button" onClick={() => setCargando(true)} className={BOTON_PRIMARIO}>
              <PlusIcon className="size-4" />
              Cargar corte del día
            </button>
          ) : null}
        </div>
      </div>

      {!corte || !datos ? (
        <div className="glass flex flex-col justify-center gap-2 rounded-[18px] p-6">
          <p className="text-base font-extrabold text-fp-ink">Aún no hay un corte cargado</p>
          <p className="max-w-2xl text-sm text-fp-dim">
            Carga los reportes del WMS del día (Item, LPN 9040, CD11, 9023 e Inventario activo 9040). Se cruzan por
            código con los cambios pendientes del registro: puede <b className="text-fp-ink">Proceder</b> si el stock de
            cada sede es menor a {UMBRAL_IL} unidades.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Avance proceder={datos.proceder} total={datos.total} fecha={corte.fecha} />
            <Panel
              titulo="Evolución"
              className="lg:col-span-2"
              leyenda={
                <>
                  <span className="mr-2 flex rounded-lg border border-fp-line bg-fp-sunken p-0.5">
                    {PERIODOS.map((p) => (
                      <button
                        key={p.valor}
                        type="button"
                        onClick={() => setPeriodo(p.valor)}
                        aria-pressed={periodo === p.valor}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${periodo === p.valor ? "bg-[#F02615] text-white" : "text-fp-dim hover:text-fp-ink"}`}
                      >
                        {p.etiqueta}
                      </button>
                    ))}
                  </span>
                  <Punto color={ROJO} /> Proceder <Punto color={AMBAR} /> Sin confirmación
                </>
              }
            >
              <Historico datos={hist} periodo={periodo} />
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel titulo="Stock por sede">
              <Barras items={[["9040", datos.sedes[0], ROJO], ["CD11", datos.sedes[1], ROJO_MEDIO], ["9023", datos.sedes[2], ROJO_OSCURO]]} />
            </Panel>
            <Panel titulo="Estado del stock">
              <Barras items={[["Con bloqueo", datos.bloqueo[0], ROJO], ["Sin bloqueo", datos.bloqueo[1], GRIS], ["UBI", datos.bloqueo[2], AMBAR]]} />
            </Panel>
            <Panel titulo="MP en el WMS">
              <Barras
                items={[
                  ["Con MP antiguo", datos.coincidencias.Diferente, AMBAR],
                  ["Ya con MP nuevo", datos.coincidencias.Coincide, ROJO],
                  ["No vino en Item", datos.coincidencias["Sin dato WMS"], GRIS],
                ]}
              />
            </Panel>
          </div>
        </>
      )}

      {cargando ? (
        <CargarCorteModal
          pendientes={pendientes}
          fechasExistentes={fechas}
          onCerrar={() => setCargando(false)}
          onListo={(nuevo) => {
            if (onGuardarCortes([...cortes.filter((c) => c.fecha !== nuevo.fecha), nuevo])) {
              onElegirCorte(nuevo.fecha);
              setCargando(false);
              const p = nuevo.filas.filter((f) => f.il === "Proceder").length;
              setAviso({ tipo: "exito", texto: `Corte ${formatearFechaCorta(nuevo.fecha)}: ${p} de ${nuevo.filas.length} cambios pendientes pueden proceder.` });
            }
          }}
        />
      ) : null}
    </section>
  );
}

/* ── Piezas visuales ────────────────────────────────────────────────── */

function Avance({
  proceder,
  total,
  fecha,
}: {
  proceder: number;
  total: number;
  fecha: string;
}) {
  const pct = total ? (100 * proceder) / total : 0;
  return (
    <div className="relative flex min-h-[184px] items-center justify-between gap-5 overflow-hidden rounded-[18px] bg-[#141414] p-6 text-white shadow-[0_24px_48px_-24px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
      <span aria-hidden="true" className="absolute -right-16 -top-20 size-56 rotate-45 rounded-[34px] bg-[#F02615]/20" />
      <span aria-hidden="true" className="absolute -bottom-12 left-[46%] size-24 rotate-45 rounded-2xl bg-[#FAB701]/15" />
      <div className="relative">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#FAB701]">Avance de confirmación IL</p>
        <p className="mt-3 text-[44px] font-extrabold leading-none tracking-tight tabular-nums">
          {proceder} <span className="text-white/55">de</span> {total}
        </p>
        <p className="mt-2 text-sm text-white/75">cambios pendientes que pueden proceder</p>
        <p className="mt-3 inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/80">
          Corte {formatearFechaCorta(fecha)}
        </p>
      </div>
      <div
        role="img"
        aria-label={`${pct.toFixed(1)} % de avance`}
        className="relative grid size-28 shrink-0 place-items-center rounded-full"
        style={{ background: `conic-gradient(${ROJO} ${pct}%, rgba(255,255,255,0.12) 0)` }}
      >
        <span className="grid size-[80%] place-items-center rounded-full bg-[#141414] text-xl font-extrabold tabular-nums">
          {pct.toLocaleString("es-PE", { maximumFractionDigits: 1 })} %
        </span>
      </div>
    </div>
  );
}

function Panel({
  titulo,
  nota,
  leyenda,
  className = "",
  children,
}: {
  titulo: string;
  nota?: string;
  leyenda?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`glass flex flex-col rounded-[18px] p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[15px] font-extrabold tracking-tight text-fp-ink">{titulo}</h3>
        {leyenda ? <div className="flex items-center gap-1.5 text-xs text-fp-dim">{leyenda}</div> : null}
      </div>
      <div className="flex-1">{children}</div>
      {nota ? <p className="mt-3 text-[11px] text-fp-faint">{nota}</p> : null}
    </div>
  );
}

function Punto({ color }: { color: string }) {
  return <span aria-hidden="true" className="ml-2 inline-block size-2.5 rounded-[2px]" style={{ background: color }} />;
}

function Barras({ items }: { items: [string, number, string][] }) {
  const max = Math.max(1, ...items.map(([, n]) => n));
  return (
    <ul className="flex flex-col gap-3.5">
      {items.map(([etiqueta, n, color]) => (
        <li key={etiqueta} className="grid grid-cols-[minmax(84px,0.8fr)_minmax(40px,1fr)_auto] items-center gap-3 text-[13px]">
          <span className="font-semibold text-fp-dim">{etiqueta}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-fp-track">
            <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(100 * n) / max}%`, background: color }} />
          </span>
          <span className="font-extrabold tabular-nums text-fp-ink">{n.toLocaleString("es-PE")}</span>
        </li>
      ))}
    </ul>
  );
}

function Historico({ datos, periodo }: { datos: [string, { fecha: string; proceder: number; total: number }][]; periodo: Periodo }) {
  const max = Math.max(1, ...datos.map(([, h]) => h.total));
  if (datos.length === 0) return <p className="text-sm text-fp-dim">Sin cortes anteriores.</p>;
  return (
    <div className="flex items-end gap-4 overflow-x-auto border-b border-fp-line px-1 pb-2 pt-2">
      {datos.map(([clave, h]) => {
        const pct = h.total ? (100 * h.proceder) / h.total : 0;
        return (
          <div
            key={clave}
            title={`Corte ${formatearFechaCorta(h.fecha)} · Proceder: ${h.proceder} · Sin confirmación: ${h.total - h.proceder}`}
            className="flex min-w-[72px] flex-1 flex-col items-center gap-1.5"
          >
            <span className="text-xs font-extrabold tabular-nums text-fp-ink">
              {h.proceder}/{h.total}
            </span>
            <div className="flex w-10 flex-col-reverse overflow-hidden rounded-t-md bg-fp-track" style={{ height: `${(96 * h.total) / max}px` }}>
              <div style={{ height: `${pct}%`, background: ROJO }} />
              <div style={{ height: `${100 - pct}%`, background: AMBAR }} />
            </div>
            <span className="whitespace-nowrap text-[10.5px] font-semibold text-fp-faint">
              {periodo === "semana" ? "Sem. " : ""}
              {clave.split("-").reverse().join("/")}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function IlBadge({ estado }: { estado: EstadoIl }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${
        estado === "Proceder" ? "bg-[#F02615]/12 text-[#F02615]" : "bg-[#FAB701]/18 text-[#b07d00]"
      }`}
    >
      {estado}
    </span>
  );
}

/** Stock por LPN de un código (solo existe para los que salieron Proceder con stock). */
export function LpnModal({ sku, filas, onCerrar }: { sku: string; filas: FilaLpn[]; onCerrar: () => void }) {
  return (
    <Modal titulo={`Stock por LPN · ${sku}`} onCerrar={onCerrar} ancho="max-w-3xl">
      <div className="overflow-x-auto rounded-xl border border-fp-line">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-fp-faint">
              {["Sede", "Ubicación", "Estado", "Nro LPN", "Cantidad", "Caja", "Bloqueos"].map((h, i) => (
                <th key={h} scope="col" className={`px-3 py-2.5 ${i >= 4 ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--fp-line)]">
            {filas.map((d, i) => (
              <tr key={`${d.lpn}-${i}`}>
                <td className="px-3 py-2">
                  <span className="rounded-full bg-fp-surface px-2 py-0.5 text-[11px] font-bold text-fp-ink">{d.sede}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-2 font-semibold text-fp-ink">{d.ubicacion}</td>
                <td className="px-3 py-2 text-fp-dim">{d.estado}</td>
                <td className="whitespace-nowrap px-3 py-2 text-fp-dim">{d.lpn}</td>
                <td className="px-3 py-2 text-right font-bold tabular-nums text-fp-ink">{d.cantidad}</td>
                <td className="px-3 py-2 text-right tabular-nums text-fp-dim">{d.cajaLpn ?? "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums text-fp-dim">{d.bloqueos ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

/* ── Carga del corte ────────────────────────────────────────────────── */

function CargarCorteModal({
  pendientes,
  fechasExistentes,
  onCerrar,
  onListo,
}: {
  pendientes: SolicitudBase[];
  fechasExistentes: string[];
  onCerrar: () => void;
  onListo: (corte: Corte) => void;
}) {
  const [fecha, setFecha] = useState(todayIso());
  const [origen, setOrigen] = useState<OrigenBase>(pendientes.length > 0 ? "registro" : "archivo");
  const [base, setBase] = useState<File | null>(null);
  const [archivos, setArchivos] = useState<Partial<Record<ClaveArchivo, File>>>({});
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  // Los reportes del WMS son opcionales (una sede sin stock puede no tener archivo).
  const cargadosWms = ARCHIVOS_WMS.filter((a) => archivos[a.clave]).length;
  // Solo falta lo imprescindible: la base por archivo, cuando ese es el origen.
  const faltan = origen === "archivo" && !base ? 1 : 0;

  async function procesar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (fechasExistentes.includes(fecha) && !window.confirm(`Ya existe el corte del ${formatearFechaCorta(fecha)}. ¿Reemplazarlo?`)) return;
    if (
      cargadosWms === 0 &&
      !window.confirm(
        "No cargaste ningún reporte del WMS. Todas las solicitudes quedarán como “Proceder” (stock 0 en todas las sedes). ¿Continuar?",
      )
    )
      return;
    setProcesando(true);
    try {
      // Solo se leen los reportes cargados; los que faltan cuentan como sin stock.
      const leidos: ArchivosWmsParcial = {};
      for (const a of ARCHIVOS_WMS) {
        const archivo = archivos[a.clave];
        if (!archivo) continue;
        leidos[a.clave] = leerCsvWms(decodificar(await archivo.arrayBuffer()), a.requeridas, a.etiqueta);
      }
      const solicitudes =
        origen === "registro" ? pendientes : baseDesdeFilas(await leerHojaExcel(base as File, "Cambio de MP", false));
      onListo(cruzarCorte(solicitudes, leidos, fecha, origen));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo procesar el corte.");
    } finally {
      setProcesando(false);
    }
  }

  return (
    <Modal titulo="Cargar corte del día" onCerrar={onCerrar} ancho="max-w-2xl">
      <form noValidate onSubmit={procesar} className="flex flex-col gap-5">
        <label className="flex flex-col gap-2 text-sm font-semibold text-fp-ink">
          Fecha del corte
          <input type="date" value={fecha} onChange={(event) => setFecha(event.target.value)} required className={`${CAMPO} w-48`} />
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold text-fp-ink">Cambios a evaluar</legend>
          <OpcionBase
            activa={origen === "registro"}
            onElegir={() => setOrigen("registro")}
            deshabilitada={pendientes.length === 0}
            titulo={`Pendientes del registro (${pendientes.length})`}
            detalle="Cambios con Procedió = No. Lo recomendado: todo queda en el registro."
          />
          <OpcionBase
            activa={origen === "archivo"}
            onElegir={() => setOrigen("archivo")}
            titulo="Archivo Cambio de MP (.xlsx / .csv)"
            detalle="Mientras los cambios no estén en el registro. Columnas CODIGO, DESCRIPCION, NUEVO MP y EN PROCESO."
          />
          {origen === "archivo" ? (
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              aria-label="Archivo Cambio de MP"
              onChange={(event) => setBase(event.target.files?.[0] ?? null)}
              className={`${CAMPO} h-auto py-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#F02615] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white`}
            />
          ) : null}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-fp-ink">Reportes del WMS (.csv)</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {ARCHIVOS_WMS.map((a) => (
              <label key={a.clave} className="flex flex-col gap-1.5 text-xs font-semibold text-fp-dim">
                <span className="flex items-center justify-between">
                  <span>
                    {a.etiqueta} <span className="font-normal text-fp-faint">(opcional)</span>
                  </span>
                  {archivos[a.clave] ? (
                    <button
                      type="button"
                      onClick={() => setArchivos((prev) => ({ ...prev, [a.clave]: undefined }))}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2FBF71] hover:text-[#F02615]"
                    >
                      <CheckIcon className="size-3.5" />
                      Quitar
                    </button>
                  ) : null}
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(event) => {
                    const archivo = event.target.files?.[0];
                    setArchivos((prev) => ({ ...prev, [a.clave]: archivo }));
                  }}
                  className={`${CAMPO} h-auto py-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-fp-surface-hover file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-fp-ink`}
                />
              </label>
            ))}
          </div>
        </fieldset>

        {error ? (
          <p role="alert" className="rounded-xl border border-[#F02615]/40 bg-[#F02615]/10 px-4 py-3 text-sm font-medium text-fp-ink">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2">
          <span className="mr-auto text-xs text-fp-faint">
            {faltan > 0
              ? "Falta el archivo Cambio de MP"
              : `${cargadosWms} de ${ARCHIVOS_WMS.length} reportes del WMS cargados`}
          </span>
          <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={procesando || faltan > 0 || !fecha} className={BOTON_PRIMARIO}>
            {procesando ? "Procesando…" : "Procesar corte"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function OpcionBase({
  activa,
  onElegir,
  titulo,
  detalle,
  deshabilitada = false,
}: {
  activa: boolean;
  onElegir: () => void;
  titulo: string;
  detalle: string;
  deshabilitada?: boolean;
}) {
  return (
    <label
      className={`flex items-start gap-3 rounded-xl border p-3 transition ${
        activa ? "border-[#F02615]/60 bg-[#F02615]/[0.08]" : "border-fp-line hover:bg-fp-surface"
      } ${deshabilitada ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
    >
      <input type="radio" checked={activa} onChange={onElegir} disabled={deshabilitada} className="mt-1 accent-[#F02615]" />
      <span>
        <span className="block text-sm font-bold text-fp-ink">{titulo}</span>
        <span className="block text-xs text-fp-dim">{detalle}</span>
      </span>
    </label>
  );
}
