"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  eliminarLlegadaHistorico,
  obtenerLlegadasHistorico,
  type HistoricoArrival,
} from "@/lib/historico-service";
import { usePermisos } from "@/lib/use-permisos";
import { Paginador, usePaginacion } from "@/components/datos-maestros/ui";

import {
  AvisoBanner,
  BarraFiltros,
  BOTON_PELIGRO,
  BOTON_SECUNDARIO,
  CAMPO,
  Chip,
  Encabezado,
  EstadoBadge,
  ETIQUETA,
  Pagina,
  Panel,
  TABLA,
  TABLA_TD,
  TABLA_TH,
} from "@/components/ui/kit";

export function HistoricoView() {
  // Borrar registros del histórico: solo Supervisor y Administrador.
  const permisos = usePermisos("garita");
  const [borrando, setBorrando] = useState<string | null>(null);
  const [data, setData] = useState<HistoricoArrival[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [ruc, setRuc] = useState("");
  const [estadoLlegada, setEstadoLlegada] = useState("");

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resultado = await obtenerLlegadasHistorico({
        fechaDesde: fechaDesde || undefined,
        fechaHasta: fechaHasta || undefined,
        ruc: ruc || undefined,
        estadoLlegada: estadoLlegada || undefined,
      });
      setData(resultado);
    } catch {
      setError("No se pudo cargar el histórico.");
    } finally {
      setLoading(false);
    }
  }, [fechaDesde, fechaHasta, ruc, estadoLlegada]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const filtrados = useMemo(() => {
    return data;
  }, [data]);

  const { visibles, ...paginacion } = usePaginacion(filtrados, 50);

  async function borrarRegistro(row: HistoricoArrival) {
    if (!permisos.eliminar) return;
    if (
      !window.confirm(
        `¿Borrar del histórico la llegada de ${row.proveedor} (${row.fecha ?? "sin fecha"})?\n\nEsta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    setBorrando(row.id);
    setError(null);
    try {
      await eliminarLlegadaHistorico(row.id);
      setData((actual) => actual.filter((item) => item.id !== row.id));
    } catch {
      setError("No se pudo borrar el registro. Inténtalo de nuevo.");
    } finally {
      setBorrando(null);
    }
  }

  function handleExport() {
    const header = [
      "Fecha",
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

    const rows = filtrados.map((row) => [
      row.fecha ?? "",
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

    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `historico-llegadas-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const sinDato = <span className="text-fp-faint">—</span>;

  return (
    <Pagina>
      <Encabezado
        modulo="Garita"
        titulo="Histórico de llegadas"
        meta={<Chip>{loading ? "Cargando…" : `${filtrados.length} registro${filtrados.length === 1 ? "" : "s"}`}</Chip>}
        acciones={
          <button type="button" onClick={handleExport} disabled={filtrados.length === 0} className={BOTON_SECUNDARIO}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="m7 10 5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            Exportar CSV
          </button>
        }
      />

      <AvisoBanner aviso={error ? { tipo: "error", texto: error } : null} />

      <BarraFiltros>
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-2" htmlFor="hist-desde">
            <span className={ETIQUETA}>Fecha desde</span>
            <input id="hist-desde" type="date" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} className={CAMPO} />
          </label>
          <label className="flex flex-col gap-2" htmlFor="hist-hasta">
            <span className={ETIQUETA}>Fecha hasta</span>
            <input id="hist-hasta" type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} className={CAMPO} />
          </label>
          <label className="flex flex-col gap-2" htmlFor="hist-ruc">
            <span className={ETIQUETA}>RUC</span>
            <input
              id="hist-ruc"
              type="text"
              inputMode="numeric"
              value={ruc}
              onChange={(e) => setRuc(e.target.value)}
              placeholder="RUC del proveedor"
              className={CAMPO}
            />
          </label>
          <label className="flex flex-col gap-2" htmlFor="hist-estado">
            <span className={ETIQUETA}>Estado de llegada</span>
            <select id="hist-estado" value={estadoLlegada} onChange={(e) => setEstadoLlegada(e.target.value)} className={CAMPO}>
              <option value="">Todos</option>
              <option value="Puntual">Puntual</option>
              <option value="Tardanza">Tardanza</option>
              <option value="Anticipado">Anticipado</option>
            </select>
          </label>
        </div>
      </BarraFiltros>

      <Panel sinPadding titulo={`Llegadas (${filtrados.length})`}>
        <div className="overflow-x-auto">
          <table className={`${TABLA} min-w-[1200px]`}>
            <caption className="sr-only">
              Histórico de llegadas con fecha, RUC, proveedor, hora solicitada, llegada, estado, unidades, conductor, licencia,
              placa y homologación.
            </caption>
            <thead>
              <tr>
                <th scope="col" className={TABLA_TH}>Fecha</th>
                <th scope="col" className={TABLA_TH}>RUC</th>
                <th scope="col" className={TABLA_TH}>Proveedor</th>
                <th scope="col" className={TABLA_TH}>Hora cita</th>
                <th scope="col" className={TABLA_TH}>Llegada</th>
                <th scope="col" className={TABLA_TH}>Estado</th>
                <th scope="col" className={`${TABLA_TH} text-right`}>Unidades</th>
                <th scope="col" className={TABLA_TH}>Conductor</th>
                <th scope="col" className={TABLA_TH}>Licencia</th>
                <th scope="col" className={TABLA_TH}>Placa</th>
                <th scope="col" className={TABLA_TH}>Homologación</th>
                {permisos.eliminar ? (
                  <th scope="col" className={`${TABLA_TH} text-right`}>Acción</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={permisos.eliminar ? 12 : 11} className="px-5 py-10 text-center text-sm text-fp-dim">
                    Cargando histórico…
                  </td>
                </tr>
              ) : filtrados.length === 0 ? (
                <tr>
                  <td colSpan={permisos.eliminar ? 12 : 11} className="px-5 py-10 text-center text-sm text-fp-dim">
                    No se encontraron registros de llegadas.
                  </td>
                </tr>
              ) : (
                visibles.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-fp-surface">
                    <td className={`${TABLA_TD} whitespace-nowrap tabular-nums`}>{row.fecha ?? "—"}</td>
                    <td className={`${TABLA_TD} font-mono text-xs text-fp-dim`}>{row.ruc}</td>
                    <td className={`${TABLA_TD} font-semibold`}>{row.proveedor}</td>
                    <td className={`${TABLA_TD} font-semibold tabular-nums`}>{row.horaSolicitada}</td>
                    <td className={`${TABLA_TD} font-semibold tabular-nums`}>{row.llegada ?? sinDato}</td>
                    <td className={TABLA_TD}>
                      <EstadoBadge estado={row.estadoLlegada ?? "pendiente"} texto={row.estadoLlegada ?? "Pendiente"} />
                    </td>
                    <td className={`${TABLA_TD} text-right tabular-nums text-fp-dim`}>
                      {row.unidadesEstimadas != null ? Number(row.unidadesEstimadas).toLocaleString("es-PE") : "—"}
                    </td>
                    <td className={TABLA_TD}>{row.conductor ?? sinDato}</td>
                    <td className={`${TABLA_TD} font-mono text-xs`}>{row.licencia ?? sinDato}</td>
                    <td className={`${TABLA_TD} font-mono text-xs`}>{row.placa ?? sinDato}</td>
                    <td className={TABLA_TD}>{row.homologacion ? <EstadoBadge estado={row.homologacion} /> : sinDato}</td>
                    {permisos.eliminar ? (
                      <td className={`${TABLA_TD} text-right`}>
                        <button
                          type="button"
                          onClick={() => void borrarRegistro(row)}
                          disabled={borrando === row.id}
                          aria-label={`Borrar del histórico la llegada de ${row.proveedor}`}
                          className={BOTON_PELIGRO}
                        >
                          {borrando === row.id ? "Borrando…" : "Borrar"}
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading ? <Paginador {...paginacion} /> : null}
      </Panel>
    </Pagina>
  );
}
