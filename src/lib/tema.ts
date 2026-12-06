/** Dos temas: "blanco" (se muestra como Gris, el de inicio) y "negro" (se muestra como Oscuro). */
export type TemaFp = "blanco" | "negro";

export const TEMA_POR_DEFECTO: TemaFp = "blanco";

/** Clave nueva: con el rediseño claro todos empiezan en Blanco y luego se guarda su elección. */
export const TEMA_STORAGE_KEY = "fp-tema-v2";

/**
 * Script que aplica el tema guardado antes de pintar la página (evita parpadeo).
 * Se inserta en <head> desde el layout raíz.
 */
export const temaInitScript = `(function () {
  try {
    var t = localStorage.getItem("${TEMA_STORAGE_KEY}");
    if (t !== "blanco" && t !== "negro") t = "${TEMA_POR_DEFECTO}";
    var c = document.documentElement.classList;
    c.remove("theme-negro", "theme-gris", "theme-blanco", "dark");
    c.add("fp", "theme-" + t);
    if (t === "negro") c.add("dark");
    document.documentElement.style.colorScheme = t === "negro" ? "dark" : "light";
  } catch (_) {}
})();`;
