"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  buscarProducto,
  descargarExcel,
  fechaArchivo,
  leerHojaExcel,
  useCatalogo,
} from "@/lib/catalogo";
import {
  COLUMNAS_PLANTILLA,
  ESTADOS_CAMBIO_MP,
  HOJA_PLANTILLA,
  cambioMpSchema,
  cargarCambiosMp,
  estadoSegunProcedio,
  filasACambiosMp,
  guardarCambiosMp,
  mpComoNumero,
  type CambioMp,
  type EstadoCambioMp,
  type Procedio,
} from "@/lib/cambios-mp";
import { generarId } from "@/lib/incidencias-maestros";
import { cargarCortes, guardarCortes, stockPorSede, type Corte, type EstadoIl, type FilaLpn } from "@/lib/seguimiento-mp";
import { IlBadge, LpnModal, ReporteIl } from "./reporte-il";
import { usePermisos } from "@/lib/use-permisos";
import { useSession } from "@/lib/use-session";
import { todayIso } from "@/lib/utils";
import {
  AvisoBanner,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  CAMPO,
  CampoSku,
  Encabezado,
  EstadoBadge,
  Indicador,
  Modal,
  Paginador,
  formatearFechaCorta,
  useAviso,
  usePaginacion,
} from "@/components/datos-maestros/ui";
import { DownloadIcon, PencilIcon, PlusIcon, SearchIcon, XIcon } from "@/components/icons";

type Formulario = {
  sku: string;
  mpAntiguo: string;
  mpNuevo: string;
  fecha: string;
  usuario: string;
  procedio: Procedio;
  estado: EstadoCambioMp;
};

type Errores = Partial<Record<keyof Formulario, string>>;

/** Fila de la tabla: un cambio del registro o un SKU del corte que aún no está registrado. */
type FilaTabla = CambioMp & { externo?: boolean };

export function CambioMpView() {
  // Auxiliar: solo ver. Supervisor y Administrador: agregar, editar, borrar y carga masiva.
  const permisos = usePermisos("datos-maestros");
  const { usuario } = useSession();
  const nombreUsuario = usuario ? `${usuario.nombres} ${usuario.apellidos}`.trim() : "";
  const { catalogo } = useCatalogo();
  const catalogoVacio = Object.keys(catalogo.productos).length === 0;

  const [lista, setLista] = useState<CambioMp[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoCambioMp | "">("");
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState<CambioMp | null>(null);
  const [form, setForm] = useState<Formulario>(() => formularioVacio(""));
  const [errores, setErrores] = useState<Errores>({});
  const [reporte, setReporte] = useState<{ archivo: string; agregados: number; errores: string[] } | null>(null);
  const [importando, setImportando] = useState(false);
  const [aviso, setAviso] = useAviso();
  const inputArchivo = useRef<HTMLInputElement | null>(null);

  const [cortes, setCortes] = useState<Corte[]>([]);
  const [fechaCorte, setFechaCorte] = useState<string | null>(null);
  const [soloPendientes, setSoloPendientes] = useState(true);
  const [ilFiltro, setIlFiltro] = useState<EstadoIl | "sin-corte" | "">("");
  const [lpnSku, setLpnSku] = useState<string | null>(null);

  useEffect(() => {
    setLista(cargarCambiosMp());
    setCortes(cargarCortes());
  }, []);

  function persistirCortes(nuevos: Corte[]): boolean {
    try {
      guardarCortes(nuevos);
      setCortes(nuevos);
      return true;
    } catch (error) {
      setAviso({ tipo: "error", texto: error instanceof Error ? error.message : "No se pudo guardar el corte." });
      return false;
    }
  }

  /** Marca como procedidos los cambios abiertos de los SKU que salieron "Proceder". */
  function aplicarCorte(skus: Set<string>): number {
    const ahora = new Date().toISOString();
    let n = 0;
    const nueva = lista.map((c) => {
      if (c.procedio !== "No" || !skus.has(c.sku)) return c;
      n++;
      return { ...c, procedio: "Sí" as const, estado: "Resuelta" as const, fechaResolucion: ahora };
    });
    return n > 0 && persistir(nueva) ? n : 0;
  }

  // Corte mostrado: el elegido o, por defecto, el más reciente (reporte del día).
  const corte = useMemo(() => {
    const orden = [...cortes].sort((a, b) => b.fecha.localeCompare(a.fecha));
    return orden.find((c) => c.fecha === fechaCorte) ?? orden[0] ?? null;
  }, [cortes, fechaCorte]);

  // Resultado del corte por SKU (el cruce es siempre por código).
  const cruce = useMemo(() => new Map((corte?.filas ?? []).map((f) => [f.codigo, f])), [corte]);
  // SKU del corte que aún no están en el registro (corte cargado desde archivo): se listan igual.
  const externas = useMemo<FilaTabla[]>(() => {
    if (!corte) return [];
    const registrados = new Set(lista.map((c) => c.sku));
    const vistos = new Set<string>();
    return corte.filas
      .filter((f) => !registrados.has(f.codigo) && !vistos.has(f.codigo) && vistos.add(f.codigo))
      .map((f) => ({
        id: `corte-${f.codigo}`,
        sku: f.codigo,
        descripcion: f.descripcion,
        mpAntiguo: f.mpWms,
        mpNuevo: Number(f.mpNuevo) || 0,
        fecha: corte.fecha,
        usuario: "Archivo del corte",
        procedio: "No" as const,
        estado: f.enProceso.toUpperCase() === "EN PROCESO" ? ("En Proceso" as const) : ("Pendiente" as const),
        fechaResolucion: null,
        origen: "excel" as const,
        externo: true,
      }));
  }, [corte, lista]);

  const lpnPorSku = useMemo(() => {
    const mapa = new Map<string, FilaLpn[]>();
    for (const d of corte?.detalle ?? []) mapa.set(d.codigo, [...(mapa.get(d.codigo) ?? []), d]);
    return mapa;
  }, [corte]);

  function persistir(nueva: CambioMp[]): boolean {
    try {
      guardarCambiosMp(nueva);
      setLista(nueva);
      return true;
    } catch (error) {
      setAviso({ tipo: "error", texto: error instanceof Error ? error.message : "No se pudo guardar." });
      return false;
    }
  }

  const mesActual = todayIso().slice(0, 7);
  const resumen = useMemo(
    () => ({
      total: lista.length,
      procedieron: lista.filter((c) => c.procedio === "Sí").length,
      pendientes: lista.filter((c) => c.procedio === "No").length,
      esteMes: lista.filter((c) => c.fecha.startsWith(mesActual)).length,
    }),
    [lista, mesActual],
  );

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return ([...lista, ...externas] as FilaTabla[])
      .filter((c) => !soloPendientes || c.procedio === "No")
      .filter((c) => {
        if (!ilFiltro) return true;
        const il = cruce.get(c.sku)?.il;
        return ilFiltro === "sin-corte" ? !il : il === ilFiltro;
      })
      .filter((c) => !estadoFiltro || c.estado === estadoFiltro)
      .filter((c) => !q || [c.sku, c.descripcion, c.usuario].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  }, [lista, externas, busqueda, estadoFiltro, soloPendientes, ilFiltro, cruce]);

  const { visibles, ...paginacion } = usePaginacion(filtrados, 25);

  function abrirNuevo() {
    setEditando(null);
    setForm(formularioVacio(nombreUsuario));
    setErrores({});
    setAbierto(true);
  }

  function abrirEdicion(cambio: CambioMp) {
    setEditando(cambio);
    setForm({
      sku: cambio.sku,
      mpAntiguo: cambio.mpAntiguo === null ? "" : String(cambio.mpAntiguo),
      mpNuevo: String(cambio.mpNuevo),
      fecha: cambio.fecha,
      usuario: cambio.usuario,
      procedio: cambio.procedio,
      estado: cambio.estado,
    });
    setErrores({});
    setAbierto(true);
  }

  function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const producto = buscarProducto(catalogo.productos, form.sku);
    const validado = cambioMpSchema.safeParse(form);
    const nuevos: Errores = {};
    if (!validado.success) {
      for (const issue of validado.error.issues) {
        const campo = issue.path[0] as keyof Formulario;
        nuevos[campo] ??= issue.message;
      }
    }
    if (form.sku.trim() && !producto) {
      nuevos.sku = "Este SKU no existe en el catálogo.";
    }
    setErrores(nuevos);
    if (!validado.success || !producto) return;

    const d = validado.data;
    const estado = estadoSegunProcedio(d.procedio, d.estado);
    const fechaResolucion =
      estado === "Resuelta" ? editando?.fechaResolucion ?? new Date().toISOString() : null;

    if (editando) {
      if (!permisos.editar) return;
      const ok = persistir(
        lista.map((c) =>
          c.id === editando.id
            ? { ...c, sku: producto.sku, descripcion: producto.descripcion, mpAntiguo: d.mpAntiguo, mpNuevo: d.mpNuevo, fecha: d.fecha, usuario: d.usuario, procedio: d.procedio, estado, fechaResolucion }
            : c,
        ),
      );
      if (ok) setAviso({ tipo: "exito", texto: `Cambio MP del SKU ${producto.sku} actualizado.` });
    } else {
      if (!permisos.crear) return;
      const nuevo: CambioMp = {
        id: generarId("MP"),
        sku: producto.sku,
        descripcion: producto.descripcion,
        mpAntiguo: d.mpAntiguo,
        mpNuevo: d.mpNuevo,
        fecha: d.fecha,
        usuario: d.usuario,
        procedio: d.procedio,
        estado,
        fechaResolucion,
        origen: "manual",
      };
      if (persistir([nuevo, ...lista])) {
        setAviso({ tipo: "exito", texto: `Cambio MP registrado para el SKU ${producto.sku}.` });
      }
    }
    setAbierto(false);
  }

  function eliminar(cambio: CambioMp) {
    if (!permisos.eliminar) return;
    if (!window.confirm(`¿Eliminar el cambio MP del SKU ${cambio.sku}?`)) return;
    if (persistir(lista.filter((c) => c.id !== cambio.id))) {
      setAviso({ tipo: "exito", texto: "Cambio MP eliminado." });
    }
  }

  function descargarPlantilla() {
    descargarExcel(`Plantilla_Master_Pack_${fechaArchivo()}.xlsx`, HOJA_PLANTILLA, [
      [...COLUMNAS_PLANTILLA],
      ["100245", "(se completa del catálogo)", "", 24, todayIso(), nombreUsuario || "Usuario", "No"],
    ]);
  }

  async function importar(archivo: File) {
    if (!permisos.crear) return;
    setImportando(true);
    try {
      const filas = await leerHojaExcel(archivo, HOJA_PLANTILLA, true);
      const { agregados, errores: erroresImportacion } = filasACambiosMp(
        filas,
        catalogo.productos,
        nombreUsuario || "Carga masiva",
      );
      if (agregados.length > 0) persistir([...agregados, ...lista]);
      setReporte({ archivo: archivo.name, agregados: agregados.length, errores: erroresImportacion });
    } catch {
      setAviso({ tipo: "error", texto: "No se pudo leer el archivo. Usa la plantilla de Cambio MP." });
    } finally {
      setImportando(false);
    }
  }

  function exportar() {
    descargarExcel(`Cambios_MP_${fechaArchivo()}.xlsx`, HOJA_PLANTILLA, [
      ["SKU", "Descripción", "MP Antiguo", "MP Nuevo", "Fecha", "Usuario", "Procedió", "Estado"],
      ...filtrados.map((c) => [
        c.sku,
        c.descripcion,
        c.mpAntiguo ?? "",
        c.mpNuevo,
        formatearFechaCorta(c.fecha),
        c.usuario,
        c.procedio,
        c.estado,
      ]),
    ]);
  }

  const productoForm = buscarProducto(catalogo.productos, form.sku);

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5">
      <Encabezado
        titulo="Cambio MP"
        descripcion="Historial de cambios de Master Pack (unidades por caja) y seguimiento de confirmación IL contra el stock del WMS."
        acciones={
          <>
            <button type="button" onClick={exportar} disabled={filtrados.length === 0} className={BOTON_SECUNDARIO}>
              <DownloadIcon className="size-4" />
              Exportar
            </button>
            {permisos.crear ? (
              <>
                <button type="button" onClick={descargarPlantilla} className={BOTON_SECUNDARIO}>
                  <DownloadIcon className="size-4" />
                  Plantilla
                </button>
                <button
                  type="button"
                  onClick={() => inputArchivo.current?.click()}
                  disabled={catalogoVacio || importando}
                  className={BOTON_SECUNDARIO}
                >
                  <PlusIcon className="size-4" />
                  {importando ? "Importando…" : "Carga masiva"}
                </button>
                <input
                  ref={inputArchivo}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={(event) => {
                    const archivo = event.target.files?.[0];
                    event.target.value = "";
                    if (archivo) void importar(archivo);
                  }}
                />
                <button type="button" onClick={abrirNuevo} disabled={catalogoVacio} className={BOTON_PRIMARIO}>
                  <PlusIcon className="size-4" />
                  Nuevo cambio
                </button>
              </>
            ) : null}
          </>
        }
      />

      <AvisoBanner aviso={aviso} />

      {catalogoVacio ? (
        <p className="rounded-xl border border-[#FAB701]/35 bg-[#FAB701]/10 px-4 py-3 text-sm text-fp-ink">
          El catálogo de productos está vacío. Hasta que el Administrador lo cargue no se pueden registrar cambios MP.
        </p>
      ) : null}

      <ReporteIl
        lista={lista}
        cortes={cortes}
        corte={corte}
        onElegirCorte={setFechaCorte}
        permisos={permisos}
        onGuardarCortes={persistirCortes}
        onMarcarProcedidos={aplicarCorte}
        setAviso={setAviso}
      />

      <section className="glass overflow-hidden rounded-[18px]">
        <div className="flex flex-wrap items-center gap-3 border-b border-fp-line p-4">
          <div role="group" aria-label="Mostrar" className="flex rounded-xl border border-fp-line bg-fp-sunken p-1">
            {(
              [
                [true, "Pendientes", resumen.pendientes + externas.length],
                [false, "Todos", resumen.total + externas.length],
              ] as const
            ).map(([valor, etiqueta, cuenta]) => (
              <button
                key={etiqueta}
                type="button"
                aria-pressed={soloPendientes === valor}
                onClick={() => setSoloPendientes(valor)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  soloPendientes === valor ? "bg-[#F02615] text-white shadow" : "text-fp-dim hover:text-fp-ink"
                }`}
              >
                {etiqueta}
                <span className={`rounded-full px-1.5 tabular-nums ${soloPendientes === valor ? "bg-white/25" : "bg-fp-surface"}`}>
                  {cuenta}
                </span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:max-w-xs">
            <SearchIcon className="pointer-events-none absolute left-3 top-3.5 size-4 text-fp-faint" />
            <input
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar SKU, descripción o usuario…"
              aria-label="Buscar cambios MP"
              className={`${CAMPO} pl-9`}
            />
          </div>
          <select
            value={ilFiltro}
            onChange={(event) => setIlFiltro(event.target.value as EstadoIl | "sin-corte" | "")}
            aria-label="Filtrar por confirmación IL"
            disabled={!corte}
            className={`${CAMPO} !w-auto`}
          >
            <option value="">IL: todos</option>
            <option value="Proceder">IL: Proceder</option>
            <option value="Sin confirmación">IL: Sin confirmación</option>
            <option value="sin-corte">IL: no evaluado</option>
          </select>
          <select
            value={estadoFiltro}
            onChange={(event) => setEstadoFiltro(event.target.value as EstadoCambioMp | "")}
            aria-label="Filtrar por estado"
            className={`${CAMPO} !w-auto`}
          >
            <option value="">Todos los estados</option>
            {ESTADOS_CAMBIO_MP.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] text-left text-sm">
            <caption className="sr-only">Registro y seguimiento IL de cambios de Master Pack</caption>
            <thead>
              <tr className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-fp-faint">
                <th scope="col" className="px-4 py-3">Fecha</th>
                <th scope="col" className="px-4 py-3">SKU</th>
                <th scope="col" className="px-4 py-3">Descripción</th>
                <th
                  scope="col"
                  className="px-4 py-3 text-center"
                  title="MP antiguo = cantidad de caja estándar actual en el WMS (archivo Item del corte, cruzado por código)"
                >
                  MP antiguo (WMS) → nuevo
                </th>
                <th scope="col" className="px-3 py-3 text-right">9040</th>
                <th scope="col" className="px-3 py-3 text-right">CD11</th>
                <th scope="col" className="px-3 py-3 text-right">9023</th>
                <th scope="col" className="px-4 py-3">
                  IL {corte ? <span className="normal-case tracking-normal">· {formatearFechaCorta(corte.fecha)}</span> : null}
                </th>
                <th scope="col" className="px-4 py-3">Estado</th>
                <th scope="col" className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--fp-line)]">
              {visibles.length === 0 ? (
                <tr>
                  <td colSpan={10}className="px-4 py-14 text-center text-sm text-fp-dim">
                    {lista.length + externas.length === 0
                      ? "Aún no hay cambios MP registrados."
                      : soloPendientes && resumen.pendientes + externas.length === 0
                        ? "No hay cambios pendientes. ¡Todo procedió!"
                        : "Ningún cambio coincide con los filtros."}
                  </td>
                </tr>
              ) : (
                visibles.map((c) => {
                  const fila = cruce.get(c.sku);
                  const sedes = fila ? stockPorSede(fila.stock) : null;
                  // El MP del WMS es el MP antiguo (actual); si ya es igual al nuevo, el cambio ya está aplicado.
                  const mpAntiguo = fila?.mpWms ?? c.mpAntiguo;
                  const yaEnWms = fila?.mpWms != null && fila.mpWms === c.mpNuevo;
                  const lpns = lpnPorSku.get(c.sku);
                  return (
                  <tr key={c.id} className="transition-colors hover:bg-fp-surface">
                    <td className="whitespace-nowrap px-4 py-3 text-fp-dim">
                      {formatearFechaCorta(c.fecha)}
                      {c.externo ? (
                        <span
                          title="Viene del archivo del corte. Regístralo (Nuevo cambio o Carga masiva) para poder marcarlo como procedido."
                          className="mt-0.5 block w-fit rounded-full bg-[#FAB701]/18 px-2 py-0.5 text-[10.5px] font-bold text-[#b07d00]"
                        >
                          No registrado
                        </span>
                      ) : (
                        <span className="block text-[11px] text-fp-faint">
                          {c.usuario}
                          {c.origen === "excel" ? " · Carga masiva" : ""}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[13px] font-semibold text-fp-ink">{c.sku}</td>
                    <td className="px-4 py-3 text-fp-ink">{c.descripcion}</td>
                    <td
                      className="whitespace-nowrap px-4 py-3 text-center tabular-nums"
                      title={
                        fila?.mpWms != null
                          ? `MP antiguo según el WMS (corte ${formatearFechaCorta(corte?.fecha ?? null)})`
                          : fila
                            ? "El código no vino en el archivo Item del corte; se muestra el MP del registro."
                            : "MP antiguo del registro (sin corte para este SKU)"
                      }
                    >
                      {yaEnWms ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="font-extrabold text-fp-ink">{c.mpNuevo}</span>
                          <span className="rounded-full bg-[#2FBF71]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#1f9d5b]">
                            Ya en WMS
                          </span>
                        </span>
                      ) : (
                        <>
                          <span className="text-fp-dim line-through decoration-fp-faint/60">{mpAntiguo ?? "—"}</span>
                          <span className="mx-2 text-fp-faint">→</span>
                          <span className="font-extrabold text-fp-ink">{c.mpNuevo}</span>
                          {fila && fila.mpWms === null ? (
                            <span className="block text-[10.5px] text-fp-faint">no vino en Item</span>
                          ) : null}
                        </>
                      )}
                    </td>
                    {[0, 1, 2].map((i) => (
                      <td
                        key={i}
                        className={`px-3 py-3 text-right tabular-nums ${
                          !sedes ? "text-fp-faint" : sedes[i] >= 200 ? "font-bold text-[#F02615]" : sedes[i] ? "text-fp-ink" : "text-fp-faint"
                        }`}
                      >
                        {sedes ? sedes[i].toLocaleString("es-PE") : "—"}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      {fila ? (
                        <span className="flex items-center gap-1.5">
                          <IlBadge estado={fila.il} />
                          {lpns ? (
                            <button
                              type="button"
                              onClick={() => setLpnSku(c.sku)}
                              aria-label={`Ver stock por LPN del SKU ${c.sku}`}
                              title="Ver stock por LPN"
                              className="whitespace-nowrap rounded-full border border-fp-line px-2 py-0.5 text-[10.5px] font-bold text-fp-dim transition hover:bg-fp-surface hover:text-fp-ink"
                            >
                              LPN {lpns.length}
                            </button>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-xs text-fp-faint">{c.procedio === "Sí" ? "—" : "No evaluado"}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={c.estado} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {permisos.editar && !c.externo ? (
                          <button
                            type="button"
                            onClick={() => abrirEdicion(c)}
                            aria-label={`Editar cambio MP del SKU ${c.sku}`}
                            className="rounded-lg border border-fp-line p-2 text-fp-dim transition hover:bg-fp-surface hover:text-fp-ink"
                          >
                            <PencilIcon className="size-4" />
                          </button>
                        ) : null}
                        {permisos.eliminar && !c.externo ? (
                          <button
                            type="button"
                            onClick={() => eliminar(c)}
                            aria-label={`Eliminar cambio MP del SKU ${c.sku}`}
                            className="rounded-lg border border-[#F02615]/30 p-2 text-[#F02615] transition hover:bg-[#F02615]/10"
                          >
                            <XIcon className="size-4" />
                          </button>
                        ) : null}
                        {!permisos.editar && !permisos.eliminar ? (
                          <span className="text-xs text-fp-faint">Solo lectura</span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Paginador {...paginacion} />
      </section>

      {lpnSku ? <LpnModal sku={lpnSku} filas={lpnPorSku.get(lpnSku) ?? []} onCerrar={() => setLpnSku(null)} /> : null}

      {abierto ? (
        <Modal titulo={editando ? "Editar cambio MP" : "Nuevo cambio MP"} onCerrar={() => setAbierto(false)}>
          <form noValidate onSubmit={guardar} className="flex flex-col gap-4">
            <CampoSku
              id="cambio-sku"
              valor={form.sku}
              productos={catalogo.productos}
              catalogoVacio={catalogoVacio}
              onCambio={(sku, producto) =>
                setForm((f) => ({
                  ...f,
                  sku,
                  // Autocompleta el MP actual registrado en el catálogo.
                  mpAntiguo: producto ? String(mpComoNumero(producto.mp) ?? "") : f.mpAntiguo,
                }))
              }
            />

            <label className="flex flex-col gap-2 text-sm font-semibold text-fp-ink" htmlFor="cambio-descripcion">
              Descripción
              <input
                id="cambio-descripcion"
                value={productoForm?.descripcion ?? ""}
                readOnly
                placeholder="Se completa al ingresar un SKU válido"
                className={`${CAMPO} cursor-not-allowed`}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="MP antiguo" error={errores.mpAntiguo} ayuda="Del catálogo">
                <input
                  id="cambio-mp-antiguo"
                  inputMode="numeric"
                  value={form.mpAntiguo}
                  onChange={(event) => setForm((f) => ({ ...f, mpAntiguo: event.target.value }))}
                  className={`${CAMPO} tabular-nums`}
                />
              </Campo>
              <Campo etiqueta="MP nuevo" obligatorio error={errores.mpNuevo}>
                <input
                  id="cambio-mp-nuevo"
                  inputMode="numeric"
                  value={form.mpNuevo}
                  onChange={(event) => setForm((f) => ({ ...f, mpNuevo: event.target.value }))}
                  aria-invalid={errores.mpNuevo ? true : undefined}
                  className={`${CAMPO} tabular-nums`}
                />
              </Campo>
              <Campo etiqueta="Fecha de cambio" obligatorio error={errores.fecha}>
                <input
                  id="cambio-fecha"
                  type="date"
                  value={form.fecha}
                  onChange={(event) => setForm((f) => ({ ...f, fecha: event.target.value }))}
                  className={CAMPO}
                />
              </Campo>
              <Campo etiqueta="Usuario" obligatorio error={errores.usuario}>
                <input
                  id="cambio-usuario"
                  value={form.usuario}
                  onChange={(event) => setForm((f) => ({ ...f, usuario: event.target.value }))}
                  className={CAMPO}
                />
              </Campo>
              <Campo etiqueta="Procedió">
                <select
                  id="cambio-procedio"
                  value={form.procedio}
                  onChange={(event) => {
                    const procedio = event.target.value as Procedio;
                    setForm((f) => ({ ...f, procedio, estado: estadoSegunProcedio(procedio, f.estado) }));
                  }}
                  className={CAMPO}
                >
                  <option value="No">No</option>
                  <option value="Sí">Sí</option>
                </select>
              </Campo>
              <Campo
                etiqueta="Estado"
                ayuda={form.procedio === "Sí" ? "Procedió = Sí: queda Resuelta" : undefined}
              >
                <select
                  id="cambio-estado"
                  value={form.estado}
                  disabled={form.procedio === "Sí"}
                  onChange={(event) => setForm((f) => ({ ...f, estado: event.target.value as EstadoCambioMp }))}
                  className={CAMPO}
                >
                  {ESTADOS_CAMBIO_MP.filter((e) => form.procedio === "Sí" || e !== "Resuelta").map((e) => (
                    <option key={e} value={e}>
                      {e}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>

            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setAbierto(false)} className={BOTON_SECUNDARIO}>
                Cancelar
              </button>
              <button type="submit" disabled={!productoForm} className={BOTON_PRIMARIO}>
                {editando ? "Guardar cambios" : "Registrar cambio"}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {reporte ? (
        <Modal titulo="Resultado de la carga masiva" onCerrar={() => setReporte(null)}>
          <div className="flex flex-col gap-4">
            <p className="text-sm text-fp-dim">
              Archivo: <span className="font-semibold text-fp-ink">{reporte.archivo}</span>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Indicador etiqueta="Agregados" valor={reporte.agregados} color="#2FBF71" />
              <Indicador
                etiqueta="Con error"
                valor={reporte.errores.length}
                color="#F02615"
                alerta={reporte.errores.length > 0}
              />
            </div>
            {reporte.errores.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-fp-faint">
                  Filas no importadas
                </p>
                <ul className="max-h-60 overflow-y-auto rounded-xl border border-fp-line bg-fp-sunken p-3 text-sm text-fp-ink">
                  {reporte.errores.slice(0, 200).map((error) => (
                    <li key={error} className="py-0.5">
                      {error}
                    </li>
                  ))}
                  {reporte.errores.length > 200 ? (
                    <li className="pt-1 text-fp-faint">… y {reporte.errores.length - 200} más.</li>
                  ) : null}
                </ul>
              </div>
            ) : null}
            <div className="flex justify-end">
              <button type="button" onClick={() => setReporte(null)} className={BOTON_PRIMARIO}>
                Entendido
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function formularioVacio(usuario: string): Formulario {
  return {
    sku: "",
    mpAntiguo: "",
    mpNuevo: "",
    fecha: todayIso(),
    usuario,
    procedio: "No",
    estado: "Pendiente",
  };
}

function Campo({
  etiqueta,
  obligatorio = false,
  error,
  ayuda,
  children,
}: {
  etiqueta: string;
  obligatorio?: boolean;
  error?: string;
  ayuda?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 text-sm font-semibold text-fp-ink">
      <span>
        {etiqueta} {obligatorio ? <span className="text-[#F02615]">*</span> : null}
      </span>
      {children}
      {error ? (
        <span className="text-xs font-semibold text-[#F02615]">{error}</span>
      ) : ayuda ? (
        <span className="text-xs font-normal text-fp-faint">{ayuda}</span>
      ) : null}
    </div>
  );
}
