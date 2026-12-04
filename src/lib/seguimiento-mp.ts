/**
 * Seguimiento IL de Cambio MP.
 *
 * Cruza los cambios de Master Pack pendientes con los reportes del WMS
 * (Item, LPN por sede e Inventario activo 9040) y decide si cada solicitud
 * puede "Proceder": el stock de cada sede (9040, CD11, 9023) debe ser menor
 * a UMBRAL_IL unidades.
 *
 * Archivo sin dependencias para poder probarlo fuera del navegador.
 */

export const UMBRAL_IL = 200;

export type EstadoIl = "Proceder" | "Sin confirmación";

/** Stock en el orden de las columnas del reporte. */
export const COLUMNAS_STOCK = [
  "9040 CB",
  "9040 SB",
  "AUTO",
  "UBI",
  "CD11 CB",
  "CD11 SB",
  "9023 CB",
  "9023 SB",
] as const;
export type Stock = [number, number, number, number, number, number, number, number];

export type SolicitudBase = {
  codigo: string;
  descripcion: string;
  mpNuevo: number | string;
  enProceso: string;
};

export type FilaCorte = SolicitudBase & {
  mpWms: number | null;
  il: EstadoIl;
  stock: Stock;
};

export type FilaLpn = {
  ubicacion: string;
  estado: string;
  lpn: string;
  codigo: string;
  descripcion: string;
  cantidad: number;
  cajaLpn: number | null;
  bloqueos: number | null;
  sede: Sede;
};

export type Sede = "9040" | "CD11" | "9023";
export type OrigenBase = "registro" | "archivo";

export type Corte = {
  fecha: string; // yyyy-mm-dd
  origenBase: OrigenBase;
  filas: FilaCorte[];
  detalle: FilaLpn[];
};

export type ResumenCorte = { fecha: string; proceder: number; total: number };

/* ── Lectura de CSV del WMS ─────────────────────────────────────────── */

export type FilaCsv = Record<string, string>;

/** Mayúsculas y sin tildes: "Número de bloqueos" → "NUMERO DE BLOQUEOS". */
export function normalizarClave(valor: string): string {
  return valor.trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
}

/** Quita el formato ="123" con que el WMS exporta los códigos. */
export function limpiarCodigo(valor: unknown): string {
  return String(valor ?? "").trim().replace(/^="(.*)"$/, "$1");
}

function numero(valor: unknown, contexto: string): number {
  const texto = String(valor ?? "").trim();
  if (!/^[-+]?\d+(?:[.,]\d+)?$/.test(texto)) {
    throw new Error(`${contexto}: cantidad numérica inválida "${texto}".`);
  }
  return Number(texto.replace(",", "."));
}

/** Elige el separador del CSV mirando la primera línea: ; , o tabulador. */
function detectarSeparador(primera: string): string {
  const candidatos = [";", "\t", ","];
  let elegido = ",";
  let maximo = 0;
  for (const sep of candidatos) {
    const veces = primera.split(sep).length - 1;
    if (veces > maximo) {
      maximo = veces;
      elegido = sep;
    }
  }
  return elegido;
}

function parsearCsv(texto: string): string[][] {
  const primera = texto.split(/\r?\n/, 1)[0] ?? "";
  const separador = detectarSeparador(primera);
  const filas: string[][] = [];
  let fila: string[] = [];
  let valor = "";
  let entreComillas = false;
  const cerrarFila = () => {
    fila.push(valor);
    if (fila.some((v) => v.trim())) filas.push(fila);
    fila = [];
    valor = "";
  };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === '"' && (entreComillas || valor === "")) {
      if (entreComillas && texto[i + 1] === '"') {
        valor += '"';
        i++;
      } else entreComillas = !entreComillas;
    } else if (!entreComillas && c === separador) {
      fila.push(valor);
      valor = "";
    } else if (!entreComillas && (c === "\n" || c === "\r")) {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      cerrarFila();
    } else valor += c;
  }
  if (entreComillas) throw new Error("El CSV tiene comillas sin cerrar.");
  cerrarFila();
  return filas;
}

/** Decodifica UTF-8 y, si falla, Windows-1252 (exportación típica del WMS). */
export function decodificar(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

/** Convierte el texto de un CSV en filas con encabezados normalizados. */
export function leerCsvWms(texto: string, requeridas: readonly string[], etiqueta: string): FilaCsv[] {
  const [cabecera = [], ...filas] = parsearCsv(texto);
  const claves = cabecera.map(normalizarClave);
  for (const columna of requeridas) {
    if (!claves.includes(columna)) throw new Error(`${etiqueta}: falta la columna ${columna}.`);
  }
  return filas.map((fila, i) => {
    if (fila.length !== claves.length) throw new Error(`${etiqueta}: la fila ${i + 2} está incompleta.`);
    return Object.fromEntries(claves.map((k, j) => [k, fila[j]]));
  });
}

/* ── Archivos que pide el corte ─────────────────────────────────────── */

const COLUMNAS_LPN = [
  "UBICACION",
  "COD ALTERNAT",
  "CANTIDAD ACTUAL",
  "NUMERO DE BLOQUEOS",
  "NRO LPN",
  "ESTADO",
  "DESCRIPCION",
  "CANTIDAD DE CAJA",
] as const;

export const ARCHIVOS_WMS = [
  { clave: "item", etiqueta: "Item WMS", requeridas: ["COD ALTERNAT", "CANTIDAD DE CAJA ESTANDAR"] },
  { clave: "lpn9040", etiqueta: "LPN 9040", requeridas: COLUMNAS_LPN },
  {
    clave: "activo9040",
    etiqueta: "Inventario activo 9040",
    requeridas: ["AREA", "UBICACION", "COD ALTERNAT", "DESCRIPCION", "CANTIDAD ACTUAL"],
  },
  { clave: "lpnCd11", etiqueta: "LPN CD11", requeridas: COLUMNAS_LPN },
  { clave: "lpn9023", etiqueta: "LPN 9023", requeridas: COLUMNAS_LPN },
] as const;

export type ClaveArchivo = (typeof ARCHIVOS_WMS)[number]["clave"];
export type ArchivosWms = Record<ClaveArchivo, FilaCsv[]>;
/** Los reportes del WMS son opcionales: una sede sin stock puede no tener archivo. */
export type ArchivosWmsParcial = Partial<ArchivosWms>;

/** Prefijos de ubicación válidos por sede y columna de stock donde inicia (CB). */
const SEDES: { sede: Sede; archivo: ClaveArchivo; prefijos: string[]; columna: number }[] = [
  { sede: "9040", archivo: "lpn9040", prefijos: ["RFA", "RCO"], columna: 0 },
  { sede: "CD11", archivo: "lpnCd11", prefijos: ["BA", "CA", "CB", "CF", "DA", "EP"], columna: 4 },
  { sede: "9023", archivo: "lpn9023", prefijos: ["RB", "RA", "RC", "RT"], columna: 6 },
];
const COL_AUTO = 2;
const COL_UBI = 3;

/** Base desde el Excel "Cambio de MP" (CODIGO, DESCRIPCION, NUEVO MP, EN PROCESO). */
export function baseDesdeFilas(filas: Record<string, unknown>[]): SolicitudBase[] {
  const base: SolicitudBase[] = [];
  filas.forEach((fila, i) => {
    const datos = Object.fromEntries(Object.entries(fila).map(([k, v]) => [normalizarClave(k), v]));
    const codigo = limpiarCodigo(datos["CODIGO"]);
    const vacia = Object.values(datos).every((v) => String(v ?? "").trim() === "");
    if (vacia) return;
    if (!codigo) throw new Error(`Base: la fila ${i + 2} no tiene CODIGO.`);
    const mp = String(datos["NUEVO MP"] ?? "").trim();
    base.push({
      codigo,
      descripcion: String(datos["DESCRIPCION"] ?? "").trim(),
      mpNuevo: /^\d+$/.test(mp) ? Number(mp) : mp,
      enProceso: String(datos["EN PROCESO"] ?? "").trim(),
    });
  });
  return base;
}

/** Cruza la base con los reportes del WMS. Misma regla que el reporte HTML. */
export function cruzarCorte(
  base: SolicitudBase[],
  archivos: ArchivosWmsParcial,
  fecha: string,
  origenBase: OrigenBase,
): Corte {
  if (base.length === 0) throw new Error("No hay solicitudes en la base del corte.");

  const mpWms = new Map<string, number>();
  for (const r of archivos.item ?? []) {
    const codigo = limpiarCodigo(r["COD ALTERNAT"]);
    const valor = (r["CANTIDAD DE CAJA ESTANDAR"] ?? "").trim();
    if (!valor) continue;
    const n = numero(valor, "Item WMS");
    if (mpWms.has(codigo) && mpWms.get(codigo) !== n) {
      throw new Error(`Item WMS tiene dos MP distintos para ${codigo}.`);
    }
    mpWms.set(codigo, n);
  }

  const stock = new Map<string, Stock>();
  const detalle: FilaLpn[] = [];
  const sumar = (r: FilaCsv, columna: number, sede: Sede, bloqueos: number | null, etiqueta: string) => {
    const codigo = limpiarCodigo(r["COD ALTERNAT"]);
    const cantidad = numero(r["CANTIDAD ACTUAL"], etiqueta);
    let s = stock.get(codigo);
    if (!s) {
      s = [0, 0, 0, 0, 0, 0, 0, 0];
      stock.set(codigo, s);
    }
    s[columna] += cantidad;
    if (cantidad > 0 && columna !== COL_AUTO) {
      const caja = (r["CANTIDAD DE CAJA"] ?? "").trim();
      detalle.push({
        ubicacion: r["UBICACION"] ?? "",
        estado: r["ESTADO"] ?? "",
        lpn: limpiarCodigo(r["NRO LPN"]) || "-",
        codigo,
        descripcion: r["DESCRIPCION"] ?? "",
        cantidad,
        cajaLpn: caja ? numero(caja, etiqueta) : null,
        bloqueos,
        sede,
      });
    }
  };

  for (const { sede, archivo, prefijos, columna } of SEDES) {
    const etiqueta = `LPN ${sede}`;
    for (const r of archivos[archivo] ?? []) {
      if (!prefijos.includes(normalizarClave(r["UBICACION"] ?? "").split("-")[0])) continue;
      const bloqueos = numero(r["NUMERO DE BLOQUEOS"], etiqueta);
      if (bloqueos < 0) throw new Error(`${etiqueta}: número de bloqueos negativo.`);
      // CB = con bloqueo, SB = sin bloqueo (columna siguiente).
      sumar(r, columna + (bloqueos === 0 ? 1 : 0), sede, bloqueos, etiqueta);
    }
  }
  for (const r of archivos.activo9040 ?? []) {
    const area = normalizarClave(r["AREA"] ?? "");
    if (area === "A") sumar(r, COL_AUTO, "9040", null, "Inventario activo");
    else if (["RCO", "DIN", "RFA", "PTB"].includes(area)) sumar(r, COL_UBI, "9040", null, "Inventario activo");
  }

  const habilitados = new Set<string>();
  const filas: FilaCorte[] = base.map((b) => {
    const s = stock.get(b.codigo) ?? [0, 0, 0, 0, 0, 0, 0, 0];
    const porSede = stockPorSede(s);
    const procede = Math.max(...porSede) < UMBRAL_IL;
    if (procede && porSede.some((x) => x > 0)) habilitados.add(b.codigo);
    return { ...b, mpWms: mpWms.get(b.codigo) ?? null, il: procede ? "Proceder" : "Sin confirmación", stock: [...s] as Stock };
  });

  return { fecha, origenBase, filas, detalle: detalle.filter((d) => habilitados.has(d.codigo)) };
}

/** [9040 (CB+SB+UBI), CD11 (CB+SB), 9023 (CB+SB)]. AUTO no cuenta. */
export function stockPorSede(s: Stock): [number, number, number] {
  return [s[0] + s[1] + s[3], s[4] + s[5], s[6] + s[7]];
}

export function resumirCorte(corte: Corte): ResumenCorte {
  return {
    fecha: corte.fecha,
    proceder: corte.filas.filter((f) => f.il === "Proceder").length,
    total: corte.filas.length,
  };
}

export type Coincidencia = "Coincide" | "Diferente" | "Sin dato WMS";
export function coincidenciaMp(fila: FilaCorte): Coincidencia {
  if (fila.mpWms === null) return "Sin dato WMS";
  return String(fila.mpNuevo) === String(fila.mpWms) ? "Coincide" : "Diferente";
}

/* ── Agrupación del histórico ───────────────────────────────────────── */

export type Periodo = "dia" | "semana" | "mes" | "anio";

export function clavePeriodo(fecha: string, periodo: Periodo): string {
  if (periodo === "dia") return fecha;
  if (periodo === "mes") return fecha.slice(0, 7);
  if (periodo === "anio") return fecha.slice(0, 4);
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // lunes de esa semana
  return d.toISOString().slice(0, 10);
}

/** Último corte de cada período hasta la fecha indicada. */
export function historico(cortes: Corte[], hasta: string, periodo: Periodo): [string, ResumenCorte][] {
  const grupos = new Map<string, ResumenCorte>();
  for (const c of [...cortes].filter((c) => c.fecha <= hasta).sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    grupos.set(clavePeriodo(c.fecha, periodo), resumirCorte(c));
  }
  return [...grupos];
}

/* ── Exportación ────────────────────────────────────────────────────── */

export const ENCABEZADO_CORTE = [
  "CODIGO",
  "DESCRIPCION",
  "NUEVO MP",
  "EN PROCESO",
  "MP ANTIGUO (WMS)",
  "CONFIRMACION DE IL",
  ...COLUMNAS_STOCK,
];
export const ENCABEZADO_LPN = [
  "UBICACIÓN",
  "ESTADO",
  "NRO LPN",
  "COD ALTERNAT",
  "DESCRIPCIÓN",
  "CANTIDAD ACTUAL",
  "CANTIDAD DE CAJA",
  "NÚMERO DE BLOQUEOS",
  "SEDE",
];

export function filaCorteATabla(f: FilaCorte): (string | number)[] {
  return [f.codigo, f.descripcion, f.mpNuevo, f.enProceso, f.mpWms ?? "", f.il, ...f.stock];
}
export function filaLpnATabla(f: FilaLpn): (string | number)[] {
  return [f.ubicacion, f.estado, f.lpn, f.codigo, f.descripcion, f.cantidad, f.cajaLpn ?? "", f.bloqueos ?? "", f.sede];
}

/* ── Almacenamiento local de cortes ─────────────────────────────────── */

const LS_CORTES = "portal-proveedores:seguimiento-mp-cortes";

export function cargarCortes(): Corte[] {
  try {
    const raw = window.localStorage.getItem(LS_CORTES);
    const lista: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(lista)
      ? (lista as Corte[]).filter((c) => c && typeof c.fecha === "string" && Array.isArray(c.filas))
      : [];
  } catch {
    return [];
  }
}

export function guardarCortes(cortes: Corte[]): void {
  try {
    window.localStorage.setItem(LS_CORTES, JSON.stringify(cortes));
  } catch {
    throw new Error("No hay espacio suficiente en este navegador para guardar el corte.");
  }
}
