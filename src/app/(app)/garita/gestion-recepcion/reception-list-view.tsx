"use client";

import { useEffect, useMemo, useState } from "react";
import {
  EXTRA_ARRIVALS_STORAGE_KEY,
  type Arrival,
} from "../registro-de-llegada/arrivals-data";
import { isoLocal, normalizeText, todayIso } from "@/lib/utils";
import { MapaPuertas } from "@/components/reception/mapa-puertas";
import { NAVES, type NaveId, type Reception } from "@/components/reception/types";
import { loadRecepciones, reiniciarRecepcion, saveRecepciones } from "@/components/reception/storage";
import { usePermisos } from "@/lib/use-permisos";
import { ReceptionBadge } from "@/components/reception/ui";
import {
  AvisoBanner,
  BarraFiltros,
  BOTON_ICONO,
  BOTON_PELIGRO,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  Buscador,
  CAMPO,
  Chip,
  claseFiltro,
  Encabezado,
  ETIQUETA,
  Pagina,
  Panel,
  TABLA,
  TABLA_TD,
  TABLA_TH,
} from "@/components/ui/kit";
import { ReceptionSummary } from "@/components/reception/summary";

/** Fecha de la recepción; las antiguas sin fecha usan el día en que se crearon. */
function fechaDe(r: Reception): string {
  if (r.fecha) return r.fecha;
  const creada = new Date(r.createdAt);
  return Number.isNaN(creada.getTime()) ? "" : isoLocal(creada);
}

function fechaCorta(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("es-PE", { weekday: "short", day: "2-digit", month: "2-digit" });
}

export function ReceptionListView() {
  // Borrar datos de una recepción: solo Supervisor y Administrador.
  const permisos = usePermisos("garita");
  const [recepciones, setRecepciones] = useState<Reception[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const id = window.setTimeout(() => setAviso(null), 5000);
    return () => window.clearTimeout(id);
  }, [aviso]);

  function borrarRecepcion(recepcion: Reception) {
    if (!permisos.eliminar) return;
    if (
      !window.confirm(
        `¿Borrar los datos de la recepción de ${recepcion.proveedor}?\n\nSe borrarán puerta, operario, incidencias y resultado. La llegada sigue registrada, así que la recepción vuelve a quedar pendiente.`,
      )
    ) {
      return;
    }
    const siguiente = recepciones.map((r) => (r.id === recepcion.id ? reiniciarRecepcion(r) : r));
    saveRecepciones(siguiente);
    setRecepciones(siguiente);
    setAviso(`Datos de la recepción de ${recepcion.proveedor} borrados. Quedó pendiente.`);
  }
  const [query, setQuery] = useState("");
  /** Nave del mapa de puertas. */
  const [nave, setNave] = useState<NaveId>("nave1");
  /** Día filtrado (aaaa-mm-dd); vacío = todas las fechas. */
  const [fecha, setFecha] = useState(() => todayIso());
  // Mientras no elijas una fecha, el filtro se ajusta solo al día que tiene recepciones.
  const [fechaAuto, setFechaAuto] = useState(true);
  function elegirFecha(valor: string) {
    setFechaAuto(false);
    setFecha(valor);
  }
  const [filterEstado, setFilterEstado] = useState<"todos" | "pendiente" | "procesando" | "finalizada">("todos");
  const [resumen, setResumen] = useState<Reception | null>(null);

  useEffect(() => {
    function cargar() {
      try {
        const lista = loadRecepciones();
        setRecepciones(lista);
        // Crear recepciones pendientes solo para llegadas que aún no tienen recepción.
        cargarLlegadasComoRecepciones(lista);
      } catch {
        // Ignorar.
      }
    }

    cargar();
  }, []);

  function cargarLlegadasComoRecepciones(existenteLista: Reception[]) {
    try {
      const raw = window.localStorage.getItem(EXTRA_ARRIVALS_STORAGE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;

      const llegadas = parsed as Arrival[];
      // La misma cita en otro día es otra recepción: la clave incluye la fecha.
      const existente = new Set(
        existenteLista.map((r) => `${r.ruc}-${r.horaSolicitada}-${fechaDe(r)}`),
      );

      const nuevas: Reception[] = llegadas
        .filter((a) => a.llegada) // solo las que ya tienen hora de llegada
        .filter((a) => !existente.has(`${a.ruc}-${a.horaSolicitada}-${a.fecha || todayIso()}`))
        .map((a) => ({
          id: crypto.randomUUID(),
          arrivalKey: `${a.ruc}-${a.horaSolicitada}-${a.fecha || todayIso()}`,
          ruc: a.ruc,
          proveedor: a.proveedor,
          fecha: a.fecha || todayIso(),
          horaSolicitada: a.horaSolicitada,
          horaLlegada: a.llegada,
          unidadesEstimadas: a.unidadesEstimadas ?? "",
          estadoLlegada: a.estadoLlegada ?? "",
          conductor: a.conductor ?? "",
          licencia: a.licencia ?? "",
          placa: a.placa ?? "",
          homologacion: a.homologacion ?? "",
          puerta: null,
          operarioResponsable: null,
          horaFin: null,
          estado: "avance",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          incidencias: [],
          resultado: null,
          aceptadas: 0,
          rechazadas: 0,
          evaluadas: 0,
        }));

      if (nuevas.length > 0) {
        const next = [...existenteLista, ...nuevas];
        saveRecepciones(next);
        setRecepciones(next);
      }
    } catch {
      // Ignorar errores.
    }
  }

  function abrirResumen(recepcion: Reception) {
    let enriquecida = recepcion;
    try {
      const raw = window.localStorage.getItem(EXTRA_ARRIVALS_STORAGE_KEY);
      if (raw) {
        const llegadas = JSON.parse(raw) as Arrival[];
        const llegada = llegadas.find(
          (a) =>
            a.ruc === recepcion.ruc &&
            a.horaSolicitada === recepcion.horaSolicitada &&
            (a.fecha || todayIso()) === fechaDe(recepcion),
        );
        if (llegada) {
          enriquecida = {
            ...recepcion,
            unidadesEstimadas:
              recepcion.unidadesEstimadas ?? llegada.unidadesEstimadas,
            estadoLlegada: recepcion.estadoLlegada ?? llegada.estadoLlegada,
          };
        }
      }
    } catch {
      // Ignorar errores de lectura.
    }
    setResumen(enriquecida);
  }

  // Recepciones del día elegido.
  const delDia = useMemo(
    () => (fecha ? recepciones.filter((r) => fechaDe(r) === fecha) : recepciones),
    [recepciones, fecha],
  );
  // El mapa de puertas siempre muestra un solo día (hoy si se eligió "Todas").
  const delMapa = useMemo(() => {
    const dia = fecha || todayIso();
    return recepciones.filter((r) => fechaDe(r) === dia);
  }, [recepciones, fecha]);

  // La agenda y las llegadas pueden ser de otro día (por ejemplo, el de la agenda cargada):
  // si hoy no hay recepciones, se muestra la fecha más reciente que sí tiene.
  useEffect(() => {
    if (!fechaAuto || recepciones.length === 0) return;
    const hoy = todayIso();
    if (recepciones.some((r) => fechaDe(r) === hoy)) {
      setFecha(hoy);
      return;
    }
    const masReciente = recepciones.map(fechaDe).filter(Boolean).sort().pop();
    if (masReciente) setFecha(masReciente);
  }, [recepciones, fechaAuto]);

  function moverDia(dias: number) {
    const base = new Date(`${fecha || todayIso()}T00:00:00`);
    base.setDate(base.getDate() + dias);
    elegirFecha(isoLocal(base));
  }

  const filtered = useMemo(() => {    const term = normalizeText(query.trim());
    return delDia.filter((r) => {
      const matchTerm =
        !term ||
        normalizeText(r.ruc).includes(term) ||
        normalizeText(r.proveedor).includes(term) ||
        normalizeText(r.conductor).includes(term);
      const matchEstado =
        filterEstado === "todos" ||
        (filterEstado === "pendiente" && !r.puerta) ||
        (filterEstado === "procesando" && r.puerta && r.estado === "avance") ||
        (filterEstado === "finalizada" && r.estado === "finalizada");
      return matchTerm && matchEstado;
    });
  }, [delDia, query, filterEstado]);

  const pendientesCount = delDia.filter((r) => !r.puerta).length;
  const procesandoCount = delDia.filter(
    (r) => r.puerta && r.estado === "avance",
  ).length;
  const finalizadasCount = delDia.filter(
    (r) => r.estado === "finalizada",
  ).length;

  const filtros: { id: typeof filterEstado; texto: string }[] = [
    { id: "todos", texto: `Todos (${delDia.length})` },
    { id: "pendiente", texto: `Pendientes (${pendientesCount})` },
    { id: "procesando", texto: `Procesando (${procesandoCount})` },
    { id: "finalizada", texto: `Finalizadas (${finalizadasCount})` },
  ];

  return (
    <>
      <Pagina>
        <Encabezado
          modulo="Garita"
          titulo="Gestión de recepción"
          meta={
            <>
              <Chip>{fecha ? fechaCorta(fecha) : "Todas las fechas"}</Chip>
              <Chip tono="aviso">{pendientesCount} sin puerta</Chip>
              <Chip tono="info">{procesandoCount} en proceso</Chip>
              <Chip tono="exito">{finalizadasCount} finalizadas</Chip>
            </>
          }
        />

        <AvisoBanner aviso={aviso ? { tipo: "exito", texto: aviso } : null} />

        <BarraFiltros>
          <div className="flex flex-col gap-2">
            <label htmlFor="recep-fecha" className={ETIQUETA}>
              Fecha
            </label>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => moverDia(-1)} aria-label="Día anterior" className={BOTON_ICONO}>
                ‹
              </button>
              <input
                id="recep-fecha"
                type="date"
                value={fecha}
                max={todayIso()}
                onChange={(e) => elegirFecha(e.target.value)}
                className={`${CAMPO} w-auto font-semibold tabular-nums`}
              />
              <button
                type="button"
                onClick={() => moverDia(1)}
                disabled={!!fecha && fecha >= todayIso()}
                aria-label="Día siguiente"
                className={BOTON_ICONO}
              >
                ›
              </button>
              <button
                type="button"
                onClick={() => elegirFecha(todayIso())}
                aria-pressed={fecha === todayIso()}
                className={claseFiltro(fecha === todayIso())}
              >
                Hoy
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:ml-auto">
            <span className={ETIQUETA}>Nave</span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Nave del mapa de puertas">
              {NAVES.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setNave(n.id)}
                  aria-pressed={nave === n.id}
                  className={claseFiltro(nave === n.id)}
                >
                  {n.nombre}
                </button>
              ))}
            </div>
          </div>
        </BarraFiltros>

        <MapaPuertas recepciones={delMapa} nave={nave} />

        <Panel
          sinPadding
          titulo={`Recepciones (${filtered.length})`}
          acciones={
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
              {filtros.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterEstado(f.id)}
                  aria-pressed={filterEstado === f.id}
                  className={claseFiltro(filterEstado === f.id)}
                >
                  {f.texto}
                </button>
              ))}
            </div>
          }
        >
          <div className="border-b border-fp-line px-5 py-3">
            <Buscador
              id="recep-search"
              etiqueta="Buscar recepción"
              valor={query}
              onCambio={setQuery}
              placeholder="Buscar por RUC, proveedor o conductor"
              className="max-w-md"
            />
          </div>
          <div className="overflow-x-auto">
            <table className={TABLA}>
              <caption className="sr-only">
                Recepciones de proveedores con RUC, proveedor, hora llegada, conductor, placa, puerta, estado y rechazo.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={TABLA_TH}>RUC</th>
                  <th scope="col" className={TABLA_TH}>Proveedor</th>
                  <th scope="col" className={TABLA_TH}>Llegada</th>
                  <th scope="col" className={TABLA_TH}>Conductor</th>
                  <th scope="col" className={TABLA_TH}>Placa</th>
                  <th scope="col" className={TABLA_TH}>Puerta</th>
                  <th scope="col" className={TABLA_TH}>Estado</th>
                  <th scope="col" className={`${TABLA_TH} text-center`}>Rechazo</th>
                  <th scope="col" className={`${TABLA_TH} text-right`}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-sm text-fp-dim">
                      {fecha && delDia.length === 0
                        ? `No hay recepciones el ${fechaCorta(fecha)}.`
                        : "No se encontraron recepciones."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((recepcion) => (
                    <tr key={recepcion.id} className="transition-colors hover:bg-fp-surface">
                      <td className={`${TABLA_TD} font-mono text-xs text-fp-dim`}>{recepcion.ruc}</td>
                      <td className={`${TABLA_TD} font-semibold`}>{recepcion.proveedor}</td>
                      <td className={`${TABLA_TD} tabular-nums`}>{recepcion.horaLlegada}</td>
                      <td className={TABLA_TD}>{recepcion.conductor || "—"}</td>
                      <td className={`${TABLA_TD} font-mono text-xs`}>{recepcion.placa || "—"}</td>
                      <td className={TABLA_TD}>{recepcion.puerta || <span className="text-fp-faint">—</span>}</td>
                      <td className={TABLA_TD}>
                        {recepcion.estado === "finalizada" ? (
                          <ReceptionBadge status="finalizada" />
                        ) : recepcion.puerta ? (
                          <ReceptionBadge status="avance" />
                        ) : (
                          <ReceptionBadge status="pendiente" />
                        )}
                      </td>
                      <td className={`${TABLA_TD} text-center`}>
                        {recepcion.resultado === "rechazo-parcial" || recepcion.resultado === "rechazo-total" ? (
                          <Chip tono="aviso">Sí</Chip>
                        ) : (
                          <Chip tono="exito">No</Chip>
                        )}
                      </td>
                      <td className={`${TABLA_TD} text-right`}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (recepcion.estado === "finalizada") {
                                abrirResumen(recepcion);
                              } else {
                                window.location.href = `/garita/gestion-recepcion/${recepcion.id}`;
                              }
                            }}
                            className={recepcion.estado === "finalizada" ? BOTON_SECUNDARIO : BOTON_PRIMARIO}
                          >
                            {recepcion.estado === "finalizada" ? "Ver" : "Gestionar"}
                          </button>
                          {permisos.eliminar && (recepcion.puerta || recepcion.estado === "finalizada") ? (
                            <button
                              type="button"
                              onClick={() => borrarRecepcion(recepcion)}
                              aria-label={`Borrar datos de la recepción de ${recepcion.proveedor}`}
                              title="Borrar datos de la recepción"
                              className={BOTON_PELIGRO}
                            >
                              Borrar
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <p className="px-5 py-3 text-xs text-fp-faint">
            Mostrando {filtered.length} de {delDia.length} recepciones
            {fecha ? ` del ${fechaCorta(fecha)}` : " de todas las fechas"}
          </p>
        </Panel>
      </Pagina>

      {resumen && <ReceptionSummary recepcion={resumen} onClose={() => setResumen(null)} />}
    </>
  );
}
