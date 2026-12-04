"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrivalFormModal } from "./arrival-form-modal";
import {
  EXTRA_ARRIVALS_STORAGE_KEY,
  type Arrival,
  type ArrivalRow,
  type ArrivalStatus,
  type HomologationStatus,
} from "./arrivals-data";
import { PROVIDERS } from "./providers-data";
import { SCHEDULE_DATE, SCHEDULED_ARRIVALS } from "./scheduled-arrivals";
import { guardarLlegadaHistorico } from "@/lib/historico-service";
import {
  cargarCitasDelReporte,
  ocsPorProveedor,
  type OrdenCompraIkf,
} from "@/lib/citas-del-dia";
import { usePermisos } from "@/lib/use-permisos";
import { eliminarRecepcionDeLlegada } from "@/components/reception/storage";
import {
  normalizeArrivalStatus,
  normalizeStatus,
  normalizeText,
  todayIso,
} from "@/lib/utils";
import {
  AvisoBanner,
  BOTON_ICONO,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  Buscador,
  CAMPO,
  Chip,
  Encabezado,
  EstadoBadge,
  Indicador,
  Modal,
  Pagina,
  Panel,
  TABLA,
  TABLA_TD,
  TABLA_TH,
  Vacio,
} from "@/components/ui/kit";
import {
  CheckIcon,
  ClipboardIcon,
  ClockIcon,
  DownloadIcon,
  PencilIcon,
  PlusIcon,
  XIcon,
} from "@/components/icons";

/** OCs marcadas como recibidas en el navegador, por día y proveedor. */
const OCS_RECIBIDAS_KEY = "llegadas-ocs-recibidas";

function leerOcsRecibidas(): Record<string, string[]> {
  try {
    const raw = window.localStorage.getItem(OCS_RECIBIDAS_KEY);
    const datos: unknown = raw ? JSON.parse(raw) : {};
    return datos && typeof datos === "object" ? (datos as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

function claveOcs(fecha: string, ruc: string): string {
  return `${fecha}|${ruc}`;
}

export function ArrivalsView() {
  // Agregar llegadas: todos los roles de Garita. Editar una ya registrada: Supervisor y Administrador.
  const permisos = usePermisos("garita");
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [registered, setRegistered] = useState<Arrival[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<ArrivalRow | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  // Citas del día: del Reporte IKF cargado en el Dashboard; si no hay, datos de ejemplo.
  const [reporte, setReporte] = useState<ReturnType<typeof cargarCitasDelReporte>>(null);
  // Detalle de OC: proveedor cuyo listado de órdenes se está viendo.
  const [ocRow, setOcRow] = useState<ArrivalRow | null>(null);
  // OC marcadas como recibidas (por día y proveedor).
  const [ocsRecibidas, setOcsRecibidas] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const cargado = cargarCitasDelReporte();
    setReporte(cargado);
    setDate(cargado?.fecha ?? todayIso());

    setOcsRecibidas(leerOcsRecibidas());

    // Búsqueda que llega desde el buscador de la cabecera (?q=…).
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);

    try {
      const raw = window.localStorage.getItem(EXTRA_ARRIVALS_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRegistered(
            (parsed as Arrival[]).map((arrival) => ({
              ...arrival,
              fecha: arrival.fecha ?? todayIso(),
              horaSolicitada: arrival.horaSolicitada ?? arrival.llegada,
              estadoLlegada: normalizeArrivalStatus(arrival.estadoLlegada),
              homologacion: normalizeStatus(arrival.homologacion),
            })),
          );
        }
      }
    } catch {
      // Ignorar datos inválidos del almacenamiento local.
    }
  }, []);

  const citasActivas = reporte?.citas ?? SCHEDULED_ARRIVALS;
  const fechaCitas = reporte?.fecha ?? SCHEDULE_DATE;
  const esEjemplo = reporte === null;

  // Órdenes de compra por proveedor (RUC) según el Reporte IKF asignado.
  const ocsPorRuc = useMemo(
    () => (reporte ? ocsPorProveedor(reporte.asignado.filas) : new Map<string, OrdenCompraIkf[]>()),
    [reporte],
  );

  // OC recibidas del proveedor abierto en el detalle.
  const recibidasDe = useCallback(
    (fecha: string, ruc: string): Set<string> => new Set(ocsRecibidas[claveOcs(fecha, ruc)] ?? []),
    [ocsRecibidas],
  );

  // Marca o desmarca una OC como recibida y lo guarda en el navegador.
  const alternarOcRecibida = useCallback(
    (fecha: string, ruc: string, oc: string) => {
      setOcsRecibidas((actual) => {
        const clave = claveOcs(fecha, ruc);
        const lista = new Set(actual[clave] ?? []);
        if (lista.has(oc)) lista.delete(oc);
        else lista.add(oc);
        const siguiente = { ...actual, [clave]: [...lista] };
        if (siguiente[clave].length === 0) delete siguiente[clave];
        try {
          window.localStorage.setItem(OCS_RECIBIDAS_KEY, JSON.stringify(siguiente));
        } catch {
          // Sin persistencia si localStorage no está disponible.
        }
        return siguiente;
      });
    },
    [],
  );

  const rows = useMemo<ArrivalRow[]>(() => {
    // Solo las llegadas registradas en la fecha seleccionada.
    const delDia = registered.filter((item) => !date || item.fecha === date);
    const byRuc = new Map(delDia.map((item) => [item.ruc, item]));
    const programadas = date === fechaCitas ? citasActivas : [];

    const scheduledRows: ArrivalRow[] = programadas.map((scheduled) => {
      const done = byRuc.get(scheduled.ruc);

      if (done) {
        return {
          ruc: done.ruc,
          proveedor: done.proveedor,
          fecha: done.fecha,
          horaSolicitada: done.horaSolicitada,
          unidadesEstimadas: done.unidadesEstimadas,
          llegada: done.llegada,
          estadoLlegada: done.estadoLlegada,
          conductor: done.conductor,
          licencia: done.licencia,
          placa: done.placa,
          homologacion: done.homologacion,
        };
      }

      return {
        ruc: scheduled.ruc,
        proveedor: scheduled.proveedor,
        fecha: fechaCitas,
        horaSolicitada: scheduled.horaSolicitada,
        unidadesEstimadas: scheduled.unidadesEstimadas,
      };
    });

    const scheduledRucs = new Set(programadas.map((item) => item.ruc));
    const extraRows: ArrivalRow[] = delDia
      .filter((item) => !scheduledRucs.has(item.ruc))
      .map((item) => ({
        ruc: item.ruc,
        proveedor: item.proveedor,
        fecha: item.fecha,
        horaSolicitada: item.horaSolicitada,
        unidadesEstimadas: item.unidadesEstimadas,
        llegada: item.llegada,
        estadoLlegada: item.estadoLlegada,
        conductor: item.conductor,
        licencia: item.licencia,
        placa: item.placa,
        homologacion: item.homologacion,
      }));

    return [...scheduledRows, ...extraRows].sort((a, b) =>
      a.horaSolicitada.localeCompare(b.horaSolicitada),
    );
  }, [registered, date, fechaCitas, citasActivas]);

  const scheduledHours = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of citasActivas) {
      map[item.ruc] = item.horaSolicitada;
    }
    return map;
  }, [citasActivas]);

  const resumen = useMemo(() => {
    const llegados = rows.filter((row) => row.llegada);
    return {
      total: rows.length,
      llegados: llegados.length,
      puntuales: llegados.filter((row) => row.estadoLlegada === "Puntual").length,
      tardanzas: llegados.filter((row) => row.estadoLlegada === "Tardanza").length,
      alertas: llegados.filter(
        (row) => row.homologacion && row.homologacion !== "Vigente",
      ).length,
      unidades: rows.reduce(
        (suma, row) => suma + (Number(row.unidadesEstimadas) || 0),
        0,
      ),
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const term = normalizeText(query.trim());

    if (!term) {
      return rows;
    }

    return rows.filter((row) =>
      [row.ruc, row.proveedor, row.conductor ?? ""].some((value) =>
        normalizeText(value).includes(term),
      ),
    );
  }, [query, rows]);

  const pendingCount = useMemo(
    () => rows.filter((row) => !row.llegada).length,
    [rows],
  );

  // Total de OC del día y cuántas marcadas como recibidas (para el pie).
  const resumenOcs = useMemo(() => {
    let total = 0;
    let recibidas = 0;
    for (const row of rows) {
      const ocs = ocsPorRuc.get(row.ruc) ?? [];
      total += ocs.length;
      recibidas += (ocsRecibidas[claveOcs(row.fecha ?? date, row.ruc)] ?? []).length;
    }
    return { total, recibidas };
  }, [rows, ocsPorRuc, ocsRecibidas, date]);

  const openModal = useCallback(() => {
    setSavedName(null);
    setEditingRow(null);
    setIsModalOpen(true);
  }, []);

  const openEdit = useCallback((row: ArrivalRow) => {
    setSavedName(null);
    setEditingRow(row);
    setIsModalOpen(true);
  }, []);

  // Borrar una llegada registrada: solo Supervisor y Administrador.
  // También borra su recepción; la cita vuelve a quedar pendiente.
  const borrarLlegada = useCallback(
    (row: ArrivalRow) => {
      if (!permisos.eliminar || !row.llegada) return;
      if (
        !window.confirm(
          `¿Borrar la llegada de ${row.proveedor}?\n\nTambién se borrará su recepción (puerta, operario e incidencias). La cita volverá a quedar pendiente.`,
        )
      ) {
        return;
      }
      setRegistered((actual) => {
        const siguiente = actual.filter(
          (item) => !(item.ruc === row.ruc && item.fecha === row.fecha),
        );
        try {
          window.localStorage.setItem(EXTRA_ARRIVALS_STORAGE_KEY, JSON.stringify(siguiente));
        } catch {
          // Sin persistencia si localStorage no está disponible.
        }
        return siguiente;
      });
      eliminarRecepcionDeLlegada(row.ruc, row.horaSolicitada, row.fecha ?? date);
      setSavedName(null);
    },
    [permisos.eliminar],
  );

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setEditingRow(null);
  }, []);

  const handleSave = useCallback(async (arrival: Arrival) => {
    // Sobrescribir una llegada ya registrada requiere permiso de edición.
    const yaExiste = registered.some(
      (item) => item.ruc === arrival.ruc && item.fecha === arrival.fecha,
    );
    if ((yaExiste && !permisos.editar) || (!yaExiste && !permisos.crear)) {
      setIsModalOpen(false);
      setEditingRow(null);
      return;
    }
    setIsSaving(true);
    try {
      setRegistered((current) => {
        const next = [
          ...current.filter((item) => item.ruc !== arrival.ruc),
          arrival,
        ];
        try {
          window.localStorage.setItem(
            EXTRA_ARRIVALS_STORAGE_KEY,
            JSON.stringify(next),
          );
        } catch {
          // Si el almacenamiento local falla, la llegada se mantiene en memoria.
        }
        return next;
      });

      // Guardar también en el histórico de llegadas
      try {
        await guardarLlegadaHistorico(arrival);
      } catch {
        // Si el histórico falla, la llegada ya quedó guardada en localStorage.
      }

      setSavedName(arrival.proveedor);
    } catch {
      // Si algo falló, la llegada ya quedó en localStorage.
    } finally {
      // Cerrar el modal SIEMPRE, incluso si hubo errores.
      setIsModalOpen(false);
      setEditingRow(null);
      setIsSaving(false);
      window.setTimeout(() => {
        setIsModalOpen(false);
        setEditingRow(null);
        setIsSaving(false);
      }, 300);
    }
  }, [registered, permisos.crear, permisos.editar]);

  function handleExport() {
    const header = [
      "RUC",
      "Nombre del proveedor",
      "Hora solicitada",
      "Llegada",
      "Estado de llegada",
      "Unidades estimadas",
      "Nombre del conductor",
      "Licencia",
      "Placa",
      "Homologación",
    ];

    const rowsToExport = filtered.map((row) => [
      row.ruc,
      row.proveedor,
      row.horaSolicitada,
      row.llegada ?? "",
      row.estadoLlegada ?? "Pendiente",
      row.unidadesEstimadas ?? "",
      row.conductor ?? "",
      row.licencia ?? "",
      row.placa ?? "",
      row.homologacion ?? "",
    ]);

    const csv = [header, ...rowsToExport]
      .map((row) =>
        row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `llegadas-${date || "hoy"}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const sinDato = <span className="text-fp-faint">—</span>;

  return (
    <>
      <Pagina>
        <Encabezado
          modulo="Garita"
          titulo="Llegadas del día"
          meta={
            <>
              <Chip>{formatearFechaLarga(date)}</Chip>
              {pendingCount > 0 ? (
                <Chip tono="aviso">
                  <ClockIcon className="size-3.5" />
                  {pendingCount} por llegar
                </Chip>
              ) : null}
              {/* Solo se avisa cuando NO hay agenda real asignada. */}
              {esEjemplo ? <Chip tono="aviso">Citas de ejemplo: guarda el Dashboard de citas</Chip> : null}
            </>
          }
          acciones={
            permisos.crear ? (
              <button type="button" onClick={openModal} className={BOTON_PRIMARIO}>
                <PlusIcon className="size-4" />
                Registrar llegada
              </button>
            ) : null
          }
        />

        <section aria-label="Resumen del día" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          <Indicador etiqueta="Citas del día" valor={resumen.total} color="#76797B" />
          <Indicador
            etiqueta="Llegadas"
            valor={`${resumen.llegados}/${resumen.total}`}
            color="#7FB2FF"
            porcentaje={resumen.total ? (resumen.llegados / resumen.total) * 100 : 0}
          />
          <Indicador etiqueta="Puntuales" valor={resumen.puntuales} color="#2FBF71" />
          <Indicador etiqueta="Tardanzas" valor={resumen.tardanzas} color="#FAB701" />
          <Indicador
            etiqueta="Alertas homologación"
            valor={resumen.alertas}
            color="#F02615"
            alerta={resumen.alertas > 0}
          />
        </section>

        {savedName ? (
          <AvisoBanner aviso={{ tipo: "exito", texto: `Llegada de ${savedName} registrada correctamente.` }} />
        ) : null}

        <Panel sinPadding titulo={`Registros de llegada (${filtered.length})`}>
          <div className="flex flex-col gap-3 border-b border-fp-line px-5 py-3 sm:flex-row sm:items-center">
            <Buscador
              id="arrival-search"
              etiqueta="Buscar por RUC, proveedor o conductor"
              valor={query}
              onCambio={setQuery}
              placeholder="Buscar por RUC, proveedor o conductor"
              className="sm:max-w-md"
            />
            <div className="flex gap-2 sm:ml-auto">
              <label htmlFor="arrival-date" className="sr-only">
                Fecha de los registros
              </label>
              <input
                id="arrival-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className={`${CAMPO} w-auto tabular-nums`}
              />
              <button type="button" onClick={handleExport} className={BOTON_SECUNDARIO}>
                <DownloadIcon className="size-4" />
                Exportar
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className={`${TABLA} min-w-[1200px]`}>
              <caption className="sr-only">
                Registros de llegada de proveedores con RUC, nombre del proveedor, hora solicitada, llegada, estado de
                llegada, órdenes de compra que llegan, conductor, licencia, placa y estado de homologación.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={TABLA_TH}>RUC</th>
                  <th scope="col" className={TABLA_TH}>Proveedor</th>
                  <th scope="col" className={TABLA_TH}>Hora cita</th>
                  <th scope="col" className={TABLA_TH}>Llegada</th>
                  <th scope="col" className={TABLA_TH}>Estado</th>
                  <th scope="col" className={`${TABLA_TH} text-center`}>OC que llegan</th>
                  <th scope="col" className={TABLA_TH}>Conductor</th>
                  <th scope="col" className={TABLA_TH}>Licencia</th>
                  <th scope="col" className={TABLA_TH}>Placa</th>
                  <th scope="col" className={TABLA_TH}>Homologación</th>
                  <th scope="col" className={`${TABLA_TH} text-right`}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-5 py-10 text-center text-sm text-fp-dim">
                      No se encontraron registros que coincidan con la búsqueda.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row, index) => (
                    <tr key={`${row.ruc}-${row.horaSolicitada}-${index}`} className="transition-colors hover:bg-fp-surface">
                      <td className={`${TABLA_TD} font-mono text-xs text-fp-dim`}>{row.ruc}</td>
                      <td className={`${TABLA_TD} font-semibold`}>{row.proveedor}</td>
                      <td className={`${TABLA_TD} font-semibold tabular-nums`}>{row.horaSolicitada}</td>
                      <td className={`${TABLA_TD} font-semibold tabular-nums`}>{row.llegada ?? sinDato}</td>
                      <td className={TABLA_TD}>
                        {row.estadoLlegada ? (
                          <ArrivalStatusBadge status={row.estadoLlegada} />
                        ) : (
                          <EstadoBadge
                            estado="pendiente"
                            texto={
                              <>
                                <ClockIcon className="size-3.5" />
                                Pendiente
                              </>
                            }
                          />
                        )}
                      </td>
                      <td className={`${TABLA_TD} text-center`}>
                        {(() => {
                          const ocs = ocsPorRuc.get(row.ruc) ?? [];
                          if (ocs.length === 0) return sinDato;
                          const recibidas = recibidasDe(row.fecha ?? date, row.ruc).size;
                          const completo = recibidas === ocs.length;
                          return (
                            <button
                              type="button"
                              onClick={() => setOcRow(row)}
                              className="mx-auto inline-flex items-center gap-1.5 rounded-lg border border-fp-line-strong bg-fp-surface px-2.5 py-1 text-xs font-semibold text-fp-ink transition-colors hover:bg-fp-surface-hover"
                              title={`Ver las ${ocs.length} órdenes de compra de ${row.proveedor}`}
                            >
                              <ClipboardIcon className="size-3.5 text-fp-faint" />
                              {ocs.length} OC
                              {recibidas > 0 ? (
                                <span className={`tabular-nums ${completo ? "text-[#1f9d5b]" : "text-[#a77a00]"}`}>
                                  · {recibidas}/{ocs.length}
                                </span>
                              ) : null}
                            </button>
                          );
                        })()}
                      </td>
                      <td className={TABLA_TD}>{row.conductor ?? sinDato}</td>
                      <td className={`${TABLA_TD} font-mono text-xs`}>{row.licencia ?? sinDato}</td>
                      <td className={`${TABLA_TD} font-mono text-xs`}>{row.placa ?? sinDato}</td>
                      <td className={TABLA_TD}>{row.homologacion ? <StatusBadge status={row.homologacion} /> : sinDato}</td>
                      <td className={`${TABLA_TD} text-right`}>
                        {/* Sin llegada: registrar (agregar). Con llegada: editar. */}
                        {row.llegada ? (
                          permisos.editar || permisos.eliminar ? (
                            <div className="flex items-center justify-end gap-2">
                              {permisos.editar ? (
                                <button
                                  type="button"
                                  onClick={() => openEdit(row)}
                                  aria-label={`Editar llegada de ${row.proveedor}`}
                                  title="Editar llegada"
                                  className={BOTON_ICONO}
                                >
                                  <PencilIcon className="size-4" />
                                </button>
                              ) : null}
                              {permisos.eliminar ? (
                                <button
                                  type="button"
                                  onClick={() => borrarLlegada(row)}
                                  aria-label={`Borrar llegada de ${row.proveedor}`}
                                  title="Borrar llegada"
                                  className={`${BOTON_ICONO} !text-[#F02615] hover:!bg-[#F02615]/10`}
                                >
                                  <XIcon className="size-4" />
                                </button>
                              ) : null}
                            </div>
                          ) : (
                            <span
                              className="text-xs font-semibold text-fp-faint"
                              title="Solo Supervisor o Administrador pueden editar una llegada registrada"
                            >
                              Registrada
                            </span>
                          )
                        ) : permisos.crear ? (
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            aria-label={`Registrar llegada de ${row.proveedor}`}
                            title="Registrar llegada"
                            className={BOTON_PRIMARIO}
                          >
                            <PlusIcon className="size-4" />
                            Registrar
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-1 px-5 py-3 text-xs text-fp-faint sm:flex-row sm:items-center sm:justify-between">
            <p>
              Mostrando {filtered.length} de {rows.length} registros
            </p>
            <p>
              {resumen.llegados} llegada{resumen.llegados === 1 ? "" : "s"} registrada{resumen.llegados === 1 ? "" : "s"}
              {resumenOcs.total > 0 ? (
                <> · {resumenOcs.recibidas}/{resumenOcs.total} OC recibidas</>
              ) : null}
            </p>
          </div>
        </Panel>
      </Pagina>

      {isModalOpen ? (
        <ArrivalFormModal
          providers={PROVIDERS}
          scheduledHours={scheduledHours}
          initialValues={editingRow ?? undefined}
          isSaving={isSaving}
          onClose={closeModal}
          onSave={handleSave}
        />
      ) : null}

      {ocRow ? (
        <OcsDetalle
          row={ocRow}
          ocs={ocsPorRuc.get(ocRow.ruc) ?? []}
          recibidas={recibidasDe(ocRow.fecha ?? date, ocRow.ruc)}
          puedeMarcar={permisos.crear}
          onAlternar={(oc) => alternarOcRecibida(ocRow.fecha ?? date, ocRow.ruc, oc)}
          onCerrar={() => setOcRow(null)}
        />
      ) : null}
    </>
  );
}

/** Lista de órdenes de compra de un proveedor, con marca de recibidas. */
function OcsDetalle({
  row,
  ocs,
  recibidas,
  puedeMarcar,
  onAlternar,
  onCerrar,
}: {
  row: ArrivalRow;
  ocs: OrdenCompraIkf[];
  recibidas: Set<string>;
  puedeMarcar: boolean;
  onAlternar: (oc: string) => void;
  onCerrar: () => void;
}) {
  const totalUnidades = ocs.reduce((suma, o) => suma + o.unidades, 0);
  const recibidasUnidades = ocs
    .filter((o) => recibidas.has(o.oc))
    .reduce((suma, o) => suma + o.unidades, 0);

  return (
    <Modal titulo={`OC de ${row.proveedor}`} onCerrar={onCerrar} ancho="max-w-xl">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Chip>RUC {row.ruc}</Chip>
        <Chip>Cita {row.horaSolicitada}</Chip>
        <Chip tono={recibidas.size === ocs.length && ocs.length > 0 ? "exito" : "aviso"}>
          {recibidas.size}/{ocs.length} recibidas
        </Chip>
        <Chip>{totalUnidades.toLocaleString("es-PE")} unidades</Chip>
      </div>

      {ocs.length === 0 ? (
        <Vacio titulo="Sin órdenes de compra">
          Este proveedor no tiene OC en el Reporte IKF del día.
        </Vacio>
      ) : (
        <ul className="divide-y divide-[var(--fp-line)]">
          {ocs.map((o) => {
            const recibida = recibidas.has(o.oc);
            return (
              <li key={o.oc} className="flex items-center gap-3 py-2.5">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={recibida}
                    disabled={!puedeMarcar}
                    onChange={() => onAlternar(o.oc)}
                    className="size-5 shrink-0 accent-[#2FBF71]"
                    aria-label={`Marcar la OC ${o.oc} como recibida`}
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-sm font-semibold text-fp-ink">
                      {o.oc}
                    </span>
                    <span className="block text-xs text-fp-dim">
                      Cita {o.numeroCita || "—"}
                      {o.horaInicio ? ` · ${o.horaInicio}` : ""}
                    </span>
                  </span>
                </label>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="tabular-nums text-sm text-fp-dim">
                    {o.unidades.toLocaleString("es-PE")} und.
                  </span>
                  {recibida ? (
                    <EstadoBadge estado="Recibido" texto="Recibida" />
                  ) : (
                    <EstadoBadge estado="pendiente" texto="Por llegar" />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {ocs.length > 0 ? (
        <p className="mt-4 border-t border-fp-line pt-3 text-xs text-fp-faint">
          Recibidas: {recibidasUnidades.toLocaleString("es-PE")} de{" "}
          {totalUnidades.toLocaleString("es-PE")} unidades. Se guarda en este navegador.
        </p>
      ) : null}
    </Modal>
  );
}

function formatearFechaLarga(iso: string): string {
  if (!iso) return "";
  const fecha = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(fecha.getTime())) return iso;
  const texto = fecha.toLocaleDateString("es-PE", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function ArrivalStatusBadge({ status }: { status: ArrivalStatus }) {
  return (
    <EstadoBadge
      estado={status}
      texto={
        <>
          {status === "Puntual" ? (
            <CheckIcon className="size-3.5" />
          ) : status === "Tardanza" ? (
            <ClockIcon className="size-3.5" />
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3.5"
              aria-hidden="true"
            >
              <path d="m5 11 7-7 7 7M12 4v16" />
            </svg>
          )}
          {status}
        </>
      }
    />
  );
}

function StatusBadge({ status }: { status: HomologationStatus }) {
  return (
    <EstadoBadge
      estado={status}
      texto={
        <>
          {status === "Vigente" ? (
            <CheckIcon className="size-3.5" />
          ) : status === "No homologado" ? (
            <ClockIcon className="size-3.5" />
          ) : (
            <XIcon className="size-3.5" />
          )}
          {status}
        </>
      }
    />
  );
}
