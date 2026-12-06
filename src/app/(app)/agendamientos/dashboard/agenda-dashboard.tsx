"use client";

import { useEffect, useMemo, useState } from "react";
import type { ProveedorCruce, RankingProveedor } from "@/lib/agenda-cruce";
import { useCruceStorage } from "@/lib/use-cruce-storage";
import { usePermisos } from "@/lib/use-permisos";
import {
  asignarIkfAGarita,
  cargarCitasPorProveedor,
  cargarIkfAsignado,
  cargarMetaCruce,
  type IkfAsignado,
  type MetaCruce,
} from "@/lib/citas-del-dia";
import { formatearFechaAgenda } from "@/lib/fecha-archivo";
import { registrarIncidenciasSinCita } from "@/lib/incidencias-proveedores";
import { todayIso } from "@/lib/utils";
import { ArchivoCruce } from "@/components/agenda/carga-archivos";
import {
  cargarDashboards,
  eliminarDashboard,
  formatearFechaCorta,
  formatearFechaGuardado,
  guardarDashboard,
  type DashboardGuardado,
} from "@/lib/dashboard-history";
import { ClipboardIcon, SaveIcon, TrashIcon } from "@/components/icons";
import {
  Alerta,
  AvisoBanner,
  BOTON_ICONO,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  CAMPO,
  Chip,
  ENLACE,
  Encabezado,
  GrillaIndicadores,
  Indicador,
  Modal,
  Pagina,
  Panel,
  Vacio,
} from "@/components/ui/kit";

const TOPE_LPNS = 26000;
const CAPACIDAD_PROVEEDORES = 72;

const entero = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 });

function normalizarBusqueda(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

// El resultado se persiste en useCruceStorage; el uploader solo notifica.
const sinAccion = () => {};

/** "2026-11-17" → "Martes 17/11/2026" */
function fechaTitulo(iso: string | null | undefined): string {
  if (!iso) return "";
  const fecha = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return iso;
  const dia = fecha.toLocaleDateString("es-PE", { weekday: "long" });
  const dmy = fecha.toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" });
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${dmy}`;
}

function VerTodos({
  abierto,
  onClick,
  textoCerrado,
}: {
  abierto: boolean;
  onClick: () => void;
  textoCerrado: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={abierto}
      className={`${ENLACE} self-start`}
    >
      {abierto ? "Ver menos" : textoCerrado}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`size-4 transition-transform ${abierto ? "-rotate-90" : ""}`} aria-hidden="true">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  );
}

function RankingBarChart({ items }: { items: RankingProveedor[] }) {
  const max = Math.max(...items.map((item) => item.citasDistintas), 1);

  return (
    <ul className="flex flex-col gap-3">
      {items.map((fila) => (
        <li key={fila.proveedorNormalizado} className="grid grid-cols-[minmax(0,42%)_1fr] items-center gap-3">
          <span className="truncate text-sm font-medium text-slate-800 dark:text-zinc-200" title={fila.proveedor}>
            {fila.proveedor}
          </span>
          <span className="flex items-center gap-2">
            <span
              className="h-5 rounded-r-md bg-gradient-to-r from-[#B32515] to-[#F02615]"
              style={{ width: `${Math.max(6, (fila.citasDistintas / max) * 85)}%` }}
              title={`${fila.proveedor}: ${entero.format(fila.citasDistintas)} citas`}
            />
            <span className="text-sm font-bold tabular-nums text-fp-ink">
              {entero.format(fila.citasDistintas)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Dona de atendidos (verde azulado) vs pendientes (gris) con el % sobre cada tramo. */
function DonaAtencion({ atendidos, pendientes }: { atendidos: number; pendientes: number }) {
  const total = Math.max(1, atendidos + pendientes);
  const fraccion = atendidos / total;
  const r = 76;
  const c = 2 * Math.PI * r;

  // Posición de la etiqueta en el centro angular de cada tramo (empieza arriba, sentido horario).
  const etiqueta = (desde: number, hasta: number) => {
    const angulo = ((desde + hasta) / 2) * 2 * Math.PI - Math.PI / 2;
    return { x: 100 + r * Math.cos(angulo), y: 100 + r * Math.sin(angulo) };
  };
  const pctA = Math.round(fraccion * 100);
  const pctP = 100 - pctA;
  const posA = etiqueta(0, fraccion);
  const posP = etiqueta(fraccion, 1);

  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center">
      <svg
        viewBox="0 0 200 200"
        className="aspect-square w-full max-w-[280px]"
        role="img"
        aria-label={`Atendidos: ${atendidos} (${pctA}%). Pendientes: ${pendientes} (${pctP}%).`}
      >
        <circle cx="100" cy="100" r={r} fill="none" strokeWidth="34" className="stroke-[#76797B]/35" />
        {fraccion > 0 ? (
          <circle
            cx="100"
            cy="100"
            r={r}
            fill="none"
            strokeWidth="34"
            strokeDasharray={`${fraccion * c} ${c}`}
            transform="rotate(-90 100 100)"
            className="stroke-[#F02615]"
          />
        ) : null}
        {fraccion >= 0.06 ? (
          <text x={posA.x} y={posA.y} textAnchor="middle" dominantBaseline="central" className="fill-white text-[13px] font-bold">
            {pctA}%
          </text>
        ) : null}
        {1 - fraccion >= 0.06 ? (
          <text x={posP.x} y={posP.y} textAnchor="middle" dominantBaseline="central" className="fill-fp-ink text-[13px] font-bold">
            {pctP}%
          </text>
        ) : null}
      </svg>

      <ul className="mt-4 flex flex-col gap-2 text-base">
        <li className="flex items-center gap-3">
          <span aria-hidden="true" className="size-5 rotate-45 rounded-[3px] bg-[#F02615]" />
          <span className="tabular-nums text-slate-800 dark:text-zinc-200">
            <strong>{entero.format(atendidos)} atendidos</strong> ({pctA}%)
          </span>
        </li>
        <li className="flex items-center gap-3">
          <span aria-hidden="true" className="size-5 rotate-45 rounded-[3px] bg-[#76797B]/35" />
          <span className="tabular-nums text-slate-800 dark:text-zinc-200">
            <strong>{entero.format(pendientes)}</strong> pendientes ({pctP}%)
          </span>
        </li>
      </ul>
    </div>
  );
}

/** "10:00" / "10:00:00" → minutos desde medianoche, para ordenar (sin hora al final). */
function minutosHora(hora: string | null | undefined): number {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hora ?? "").trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : Number.POSITIVE_INFINITY;
}

const VISIBLES_AGENDADOS = 10;

/** Lista de los proveedores de la Agenda que sí tienen cita en el Reporte IKF. */
function ProveedoresAgendados({ proveedores }: { proveedores: ProveedorCruce[] }) {
  // Oculto por defecto: se abre con un botón solo cuando se necesita.
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [verTodos, setVerTodos] = useState(false);

  const agendados = useMemo(
    () =>
      proveedores
        .filter((p) => p.estado !== "pendiente")
        .sort(
          (a, b) =>
            minutosHora(a.horaInicio) - minutosHora(b.horaInicio) ||
            a.proveedorOriginal.localeCompare(b.proveedorOriginal),
        ),
    [proveedores],
  );

  const termino = normalizarBusqueda(busqueda);
  const filtrados = termino
    ? agendados.filter(
        (p) =>
          normalizarBusqueda(p.proveedorOriginal).includes(termino) ||
          (p.ruc ?? "").toLowerCase().includes(termino.replace(/\s+/g, "")),
      )
    : agendados;
  const visibles = verTodos || termino ? filtrados : filtrados.slice(0, VISIBLES_AGENDADOS);

  const boton = (
    <button
      type="button"
      onClick={() => setAbierto((v) => !v)}
      aria-expanded={abierto}
      aria-controls="panel-agendados"
      className={BOTON_SECUNDARIO}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`size-4 transition-transform ${abierto ? "rotate-180" : ""}`} aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
      {abierto ? "Ocultar proveedores agendados" : `Ver proveedores agendados (${entero.format(agendados.length)})`}
    </button>
  );

  if (!abierto) return <div className="flex">{boton}</div>;

  return (
    <Panel
      id="panel-agendados"
      titulo={`Proveedores agendados (${entero.format(agendados.length)})`}
      acciones={boton}
    >
      {agendados.length === 0 ? (
        <Vacio titulo="Sin proveedores agendados">
          Ningún proveedor de la Agenda tiene cita en el Reporte IKF. Revisa que ambos archivos sean del mismo día.
        </Vacio>
      ) : (
        <>
          <label htmlFor="buscar-agendado" className="sr-only">
            Buscar proveedor agendado por nombre o RUC
          </label>
          <input
            id="buscar-agendado"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o RUC"
            className={`${CAMPO} sm:max-w-sm`}
          />
          <div className={`mt-3 overflow-x-auto ${verTodos || termino ? "max-h-[480px] overflow-y-auto" : ""}`}>
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="sticky top-0 bg-fp-surface text-[11px] font-bold uppercase tracking-[0.12em] text-fp-faint">
                <tr>
                  <th scope="col" className="px-2 py-2">Hora</th>
                  <th scope="col" className="px-2 py-2">Proveedor</th>
                  <th scope="col" className="px-2 py-2">RUC</th>
                  <th scope="col" className="px-2 py-2 text-right">Citas</th>
                  <th scope="col" className="px-2 py-2 text-right">Unid. estimadas</th>
                  <th scope="col" className="px-2 py-2 text-right">LPN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--fp-line)] text-fp-ink">
                {visibles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-fp-dim">
                      Sin coincidencias.
                    </td>
                  </tr>
                ) : (
                  visibles.map((p, i) => (
                    <tr key={`${p.proveedorNormalizado}-${p.cdDestino}-${i}`} title={p.observaciones.join("\n") || undefined}>
                      <td className="whitespace-nowrap px-2 py-2.5 tabular-nums">{p.horaInicio ?? "—"}</td>
                      <td className="max-w-[280px] truncate px-2 py-2.5 font-medium" title={p.proveedorOriginal}>
                        {p.proveedorOriginal}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5 font-mono text-xs tabular-nums text-fp-dim">
                        {p.ruc ?? "Sin RUC"}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums" title={p.citaMatch ? `Cita ${p.citaMatch}` : undefined}>
                        {entero.format(p.numCitasDistintas)}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{entero.format(p.totalUnidadesEstimadas)}</td>
                      <td className="px-2 py-2.5 text-right font-semibold tabular-nums">
                        {p.lpns == null ? "—" : entero.format(Math.round(p.lpns))}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {agendados.length > VISIBLES_AGENDADOS && !termino ? (
            <div className="mt-auto border-t border-fp-line pt-3">
              <VerTodos abierto={verTodos} onClick={() => setVerTodos((v) => !v)} textoCerrado="Ver todos los agendados" />
            </div>
          ) : null}
        </>
      )}
    </Panel>
  );
}

function HistorialModal({
  dashboards,
  onCerrar,
  onVer,
  onEliminar,
}: {
  dashboards: DashboardGuardado[];
  onCerrar: () => void;
  onVer: (dashboard: DashboardGuardado) => void;
  onEliminar?: (id: string) => void;
}) {
  return (
    <Modal titulo={`Historial de dashboards (${dashboards.length})`} onCerrar={onCerrar} ancho="max-w-4xl">
      {dashboards.length === 0 ? (
        <Vacio titulo="No hay dashboards guardados">
          Usa «Guardar dashboard» para conservar el cruce del día.
        </Vacio>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dashboards.map((dashboard) => (
            <article
              key={dashboard.id}
              className="flex flex-col gap-4 rounded-2xl border border-fp-line bg-fp-surface p-4 transition-colors hover:bg-fp-surface-hover"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-fp-ink">
                    Agenda del {formatearFechaCorta(dashboard.fechaCitas ?? dashboard.resultado.fechaProceso)}
                  </h3>
                  <p className="mt-0.5 text-xs text-fp-faint">
                    Guardado {formatearFechaGuardado(dashboard.guardadoEn)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-3 gap-2">
                {[
                  { k: "Citas", v: dashboard.resultado.totalCitasDistintas, c: "#2FBF71" },
                  { k: "Pendientes", v: dashboard.resultado.proveedoresSinCita, c: "#FAB701" },
                  { k: "LPN", v: Math.round(dashboard.resultado.avanceLpns), c: "#F02615" },
                ].map((dato) => (
                  <div key={dato.k} className="rounded-xl border border-fp-line bg-fp-sunken px-2.5 py-2">
                    <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-fp-faint">{dato.k}</dt>
                    <dd className="mt-0.5 text-base font-extrabold tabular-nums" style={{ color: dato.c }}>
                      {entero.format(dato.v)}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-auto flex gap-2">
                <button type="button" onClick={() => onVer(dashboard)} className={`${BOTON_PRIMARIO} flex-1`}>
                  <ClipboardIcon className="size-4" />
                  Ver
                </button>
                {onEliminar ? (
                  <button
                    type="button"
                    onClick={() => onEliminar(dashboard.id)}
                    aria-label={`Eliminar dashboard del ${formatearFechaGuardado(dashboard.guardadoEn)}`}
                    className={`${BOTON_ICONO} hover:!text-[#F02615]`}
                  >
                    <TrashIcon className="size-4" />
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </Modal>
  );
}

/** `pie`: contenido que va pegado debajo del dashboard (Detalle de carga por hora). */
export function AgendaDashboard({ pie }: { pie?: React.ReactNode }) {
  const { resultado, limpiar } = useCruceStorage();
  // Auxiliar: solo ver. Supervisor y Administrador: cargar, guardar y borrar.
  const permisos = usePermisos("agendamientos");
  const [dashboards, setDashboards] = useState<DashboardGuardado[]>([]);
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const [seleccionado, setSeleccionado] = useState<DashboardGuardado | null>(
    null
  );
  const [aviso, setAviso] = useState<{
    tipo: "exito" | "error";
    texto: string;
  } | null>(null);
  // Fecha de la agenda (del nombre del archivo) e IKF que usa Garita.
  const [meta, setMeta] = useState<MetaCruce | null>(null);
  const [ikfGarita, setIkfGarita] = useState<IkfAsignado | null>(null);
  const [busquedaPendiente, setBusquedaPendiente] = useState("");
  const [verTodosPendientes, setVerTodosPendientes] = useState(false);
  const [verTodoRanking, setVerTodoRanking] = useState(false);

  useEffect(() => {
    setDashboards(cargarDashboards());
    setIkfGarita(cargarIkfAsignado());
  }, []);

  useEffect(() => {
    setMeta(cargarMetaCruce());
  }, [resultado]);

  useEffect(() => {
    if (!aviso) return;
    const timeout = setTimeout(() => setAviso(null), 7000);
    return () => clearTimeout(timeout);
  }, [aviso]);

  // ¿El cruce actual ya está asignado a Garita?
  const asignadoAGarita = Boolean(
    ikfGarita &&
      meta &&
      ikfGarita.archivoReporte === meta.archivoReporte &&
      ikfGarita.asignadoEn >= meta.procesadoEn,
  );

  const resultadoVisible = seleccionado?.resultado ?? resultado;

  // Proveedores pendientes ordenados: se memoriza para no reordenar en cada
  // tecleo de la búsqueda ni al alternar "ver todos".
  const pendientes = useMemo(
    () =>
      (resultadoVisible?.proveedoresAgenda ?? [])
        .filter((p: ProveedorCruce) => p.estado === "pendiente")
        .sort((a: ProveedorCruce, b: ProveedorCruce) => a.proveedorOriginal.localeCompare(b.proveedorOriginal)),
    [resultadoVisible],
  );

  const guardarActual = () => {
    if (!resultado || !permisos.crear) return;
    try {
      // Día de la agenda: el del nombre del archivo; si no se detectó, la fecha de las citas del IKF.
      const citas = cargarCitasPorProveedor();
      const fechaCitas = cargarMetaCruce()?.fechaAgenda ?? citas?.fecha ?? todayIso();
      const entrada = guardarDashboard(resultado, {
        fechaCitas,
        citasPorProveedor: citas?.proveedores ?? [],
      });
      setDashboards((actuales) => [entrada, ...actuales]);

      // Proveedores de la Agenda sin cita → incidencia "No generó su cita".
      const sinCita = resultado.proveedoresAgenda
        .filter((p) => p.estado === "pendiente")
        .map((p) => p.proveedorOriginal);
      const registradas = registrarIncidenciasSinCita(sinCita, fechaCitas);

      // El IKF del cruce pasa a ser el valor principal de Garita (Registro de llegada).
      const asignado = asignarIkfAGarita();

      const partes = [
        `Dashboard del ${formatearFechaAgenda(fechaCitas)} guardado.`,
        asignado
          ? "Garita ya usa estas citas para registrar llegadas."
          : "No se pudo asignar el IKF a Garita: vuelve a cargar los archivos.",
        registradas > 0
          ? `Se registraron ${registradas} incidencia${registradas === 1 ? "" : "s"} "No generó su cita".`
          : "",
      ];
      setAviso({ tipo: asignado ? "exito" : "error", texto: partes.filter(Boolean).join(" ") });
      setMeta(cargarMetaCruce());
      setIkfGarita(cargarIkfAsignado());
    } catch {
      setAviso({
        tipo: "error",
        texto: "No se pudo guardar el dashboard. Verifica el espacio disponible.",
      });
    }
  };

  const borrarGuardado = (id: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("¿Eliminar este dashboard guardado?")
    ) {
      return;
    }
    setDashboards(eliminarDashboard(id));
    if (seleccionado?.id === id) {
      setSeleccionado(null);
    }
    setAviso({ tipo: "exito", texto: "Dashboard eliminado del historial." });
  };

  if (!resultadoVisible) {
    return (
      <>
        <Pagina>
          <Encabezado
            modulo="Agendamientos"
            titulo="Dashboard de citas"
            meta={<Chip tono="aviso">Faltan la Agenda CD40 y el Reporte IKF</Chip>}
            acciones={
              dashboards.length > 0 ? (
                <button type="button" onClick={() => setHistorialAbierto(true)} className={BOTON_SECUNDARIO}>
                  <ClipboardIcon className="size-4" />
                  Historial ({dashboards.length})
                </button>
              ) : null
            }
          />
          <ArchivoCruce onResultado={sinAccion} />
          {pie}
        </Pagina>

        {historialAbierto && (
          <HistorialModal
            dashboards={dashboards}
            onCerrar={() => setHistorialAbierto(false)}
            onVer={(dashboard) => {
              setSeleccionado(dashboard);
              setHistorialAbierto(false);
            }}
            onEliminar={permisos.eliminar ? borrarGuardado : undefined}
          />
        )}
      </>
    );
  }

  const {
    totalProveedoresAgenda,
    proveedoresConCita,
    proveedoresSinCita,
    totalCitasDistintas,
    avanceLpns,
    avanceLpnsPorcentaje,
    proveedoresRanking,
    rankingVacio,
    alertaCapacidadLpns,
    alertaCapacidadProveedores,
    fechaProceso,
  } = resultadoVisible;

  const termino = normalizarBusqueda(busquedaPendiente);
  const pendientesFiltrados = termino
    ? pendientes.filter(
        (p: ProveedorCruce) =>
          normalizarBusqueda(p.proveedorOriginal).includes(termino) ||
          (p.ruc ?? "").toLowerCase().includes(termino.replace(/\s+/g, "")),
      )
    : pendientes;
  const pendientesVisibles = verTodosPendientes || termino ? pendientesFiltrados : pendientesFiltrados.slice(0, 7);
  const rankingVisible = verTodoRanking ? proveedoresRanking : proveedoresRanking.slice(0, 7);

  const excesoLpns = Math.round(avanceLpns) - TOPE_LPNS;
  const excesoProveedores = totalProveedoresAgenda - CAPACIDAD_PROVEEDORES;
  const partesExceso = [
    alertaCapacidadLpns && excesoLpns > 0 ? `+${entero.format(excesoLpns)} LPNs` : "",
    alertaCapacidadProveedores && excesoProveedores > 0 ? `+${entero.format(excesoProveedores)} proveedores` : "",
  ].filter(Boolean);

  const fechaAgenda = seleccionado
    ? (seleccionado.fechaCitas ?? fechaProceso)
    : (meta?.fechaAgenda ?? fechaProceso);

  return (
    <>
      <Pagina>
        <Encabezado
          modulo="Agendamientos"
          titulo="Agenda generada"
          meta={
            <>
              <Chip>{fechaTitulo(fechaAgenda)}</Chip>
              {seleccionado ? (
                <Chip tono="info">Dashboard guardado</Chip>
              ) : asignadoAGarita ? (
                <Chip tono="exito">Asignado a Garita</Chip>
              ) : (
                <Chip tono="aviso">Aún no asignado a Garita</Chip>
              )}
            </>
          }
          acciones={
            <>
              {permisos.crear || seleccionado ? (
                <button
                  type="button"
                  onClick={() => {
                    if (seleccionado) {
                      setSeleccionado(null);
                      return;
                    }
                    limpiar();
                  }}
                  className={BOTON_SECUNDARIO}
                >
                  {seleccionado ? "Volver al dashboard actual" : "Reprocesar cruce"}
                </button>
              ) : null}
              <button type="button" onClick={() => setHistorialAbierto(true)} className={BOTON_SECUNDARIO}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M12 7v5l3 2" />
                </svg>
                Historial ({dashboards.length})
              </button>
              {permisos.crear ? (
                <button
                  type="button"
                  onClick={guardarActual}
                  disabled={Boolean(seleccionado)}
                  title={
                    seleccionado
                      ? "Vuelve al dashboard actual para guardarlo."
                      : "Guarda el dashboard en el historial y asigna sus citas IKF a Garita."
                  }
                  className={BOTON_PRIMARIO}
                >
                  <SaveIcon className="size-4" />
                  Guardar dashboard
                </button>
              ) : null}
            </>
          }
        />

        <AvisoBanner aviso={aviso} />
        {seleccionado ? (
          <AvisoBanner
            aviso={{ tipo: "info", texto: `Viendo el dashboard guardado el ${formatearFechaGuardado(seleccionado.guardadoEn)}.` }}
          />
        ) : null}

        {/* LPN enteros: también redondea dashboards guardados antes de este cambio. */}
        <GrillaIndicadores etiqueta="Indicadores de la agenda">
          <Indicador
            etiqueta="LPNs programados"
            valor={entero.format(Math.round(avanceLpns))}
            detalle={`Capacidad ${entero.format(TOPE_LPNS)} · ${avanceLpnsPorcentaje.toFixed(1)}%`}
            porcentaje={avanceLpnsPorcentaje}
            alerta={alertaCapacidadLpns}
            color="#F02615"
          />
          <Indicador
            etiqueta="Proveedores agendados"
            valor={entero.format(totalProveedoresAgenda)}
            detalle={`Capacidad ${entero.format(CAPACIDAD_PROVEEDORES)}`}
            porcentaje={(totalProveedoresAgenda / CAPACIDAD_PROVEEDORES) * 100}
            alerta={alertaCapacidadProveedores}
            color="#4C8DFF"
          />
          <Indicador etiqueta="Citas totales" valor={entero.format(totalCitasDistintas)} color="#2FBF71" />
          <Indicador
            etiqueta="Proveedores pendientes"
            valor={entero.format(proveedoresSinCita)}
            detalle={`${entero.format(proveedoresConCita)} con cita`}
            color="#FAB701"
          />
        </GrillaIndicadores>

        {partesExceso.length > 0 ? <Alerta>Capacidad excedida: {partesExceso.join(" y ")}.</Alerta> : null}

        <div className="grid items-stretch gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {/* Top de citas por proveedor */}
          <Panel
            className="min-h-[420px]"
            titulo={
              verTodoRanking
                ? `Citas por proveedor (${proveedoresRanking.length})`
                : `Top ${Math.min(7, proveedoresRanking.length)} · Citas por proveedor`
            }
          >
            {rankingVacio ? (
              <Vacio titulo="Sin proveedores con varias citas">Ningún proveedor tiene más de una cita en el día.</Vacio>
            ) : (
              <>
                <div className={verTodoRanking ? "max-h-[420px] overflow-y-auto pr-1" : ""}>
                  <RankingBarChart items={rankingVisible} />
                </div>
                {proveedoresRanking.length > 7 ? (
                  <div className="mt-auto border-t border-fp-line pt-3">
                    <VerTodos abierto={verTodoRanking} onClick={() => setVerTodoRanking((v) => !v)} textoCerrado="Ver todos" />
                  </div>
                ) : null}
              </>
            )}
          </Panel>

          {/* Dona de atención */}
          <Panel className="min-h-[420px]" titulo="Atención de proveedores">
            <DonaAtencion atendidos={proveedoresConCita} pendientes={proveedoresSinCita} />
          </Panel>

          {/* Proveedores pendientes */}
          <Panel
            className="min-h-[420px] lg:col-span-2 2xl:col-span-1"
            titulo={`Proveedores pendientes (${entero.format(pendientes.length)})`}
          >
            {pendientes.length === 0 ? (
              <Vacio titulo="Sin pendientes">Todos los proveedores de la agenda tienen cita en el Reporte IKF.</Vacio>
            ) : (
              <>
                <label htmlFor="buscar-pendiente" className="sr-only">
                  Buscar proveedor pendiente por nombre o RUC
                </label>
                <div className="relative">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fp-faint" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                  <input
                    id="buscar-pendiente"
                    type="search"
                    value={busquedaPendiente}
                    onChange={(e) => setBusquedaPendiente(e.target.value)}
                    placeholder="Buscar por nombre o RUC"
                    className={`${CAMPO} pl-9`}
                  />
                </div>
                <ul className={`mt-2 divide-y divide-[var(--fp-line)] ${verTodosPendientes || termino ? "max-h-[360px] overflow-y-auto pr-1" : ""}`}>
                  {pendientesVisibles.length === 0 ? (
                    <li className="py-6 text-center text-sm text-fp-dim">Sin coincidencias.</li>
                  ) : (
                    pendientesVisibles.map((fila: ProveedorCruce, i: number) => (
                      <li
                        key={`${fila.proveedorNormalizado}-${fila.cdDestino}-${i}`}
                        className="flex items-center justify-between gap-3 px-1 py-2.5 text-sm text-fp-ink"
                        title={[fila.proveedorOriginal, ...fila.observaciones].join("\n")}
                      >
                        <span className="truncate font-medium">{fila.proveedorOriginal}</span>
                        <span
                          className={`shrink-0 font-mono text-xs tabular-nums ${fila.ruc ? "text-fp-dim" : "font-semibold text-[#F02615]"}`}
                        >
                          {fila.ruc ?? "Sin RUC"}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
                {pendientes.length > 7 && !termino ? (
                  <div className="mt-auto border-t border-fp-line pt-3">
                    <VerTodos
                      abierto={verTodosPendientes}
                      onClick={() => setVerTodosPendientes((v) => !v)}
                      textoCerrado="Ver todos los pendientes"
                    />
                  </div>
                ) : null}
              </>
            )}
          </Panel>
        </div>

        <ProveedoresAgendados proveedores={resultadoVisible.proveedoresAgenda} />

        {pie}
      </Pagina>

      {historialAbierto && (
        <HistorialModal
          dashboards={dashboards}
          onCerrar={() => setHistorialAbierto(false)}
          onVer={(dashboard) => {
            setSeleccionado(dashboard);
            setHistorialAbierto(false);
          }}
          onEliminar={permisos.eliminar ? borrarGuardado : undefined}
        />
      )}
    </>
  );
}
