"use client";

import { useEffect, useId, useRef, useState } from "react";
import { TEMA_POR_DEFECTO, TEMA_STORAGE_KEY, type TemaFp } from "@/lib/tema";

const TEMAS: { id: TemaFp; nombre: string; muestra: string }[] = [
  { id: "blanco", nombre: "Gris", muestra: "#e4e2e3" },
  { id: "negro", nombre: "Oscuro", muestra: "#1a1718" },
];

function aplicarTema(tema: TemaFp) {
  const clases = document.documentElement.classList;
  clases.remove("theme-negro", "theme-gris", "theme-blanco", "dark");
  clases.add("fp", `theme-${tema}`);
  if (tema === "negro") clases.add("dark");
  document.documentElement.style.colorScheme = tema === "negro" ? "dark" : "light";
  try {
    window.localStorage.setItem(TEMA_STORAGE_KEY, tema);
  } catch {
    // Sin persistencia si localStorage no está disponible.
  }
}

/**
 * Selector de tema: un botón con ícono que abre un desplegable con los temas.
 * Pensado para ir sobre la franja roja del encabezado.
 */
export function ThemeSwitcher({ className = "" }: { className?: string }) {
  const [tema, setTema] = useState<TemaFp>(TEMA_POR_DEFECTO);
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    const clases = document.documentElement.classList;
    setTema(TEMAS.find((t) => clases.contains(`theme-${t.id}`))?.id ?? TEMA_POR_DEFECTO);
  }, []);

  // Cierra al hacer clic fuera o con Escape.
  useEffect(() => {
    if (!abierto) return;
    function clicFuera(evento: MouseEvent) {
      if (contenedor.current && !contenedor.current.contains(evento.target as Node)) {
        setAbierto(false);
      }
    }
    function teclado(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        setAbierto(false);
        boton.current?.focus();
      }
    }
    document.addEventListener("mousedown", clicFuera);
    document.addEventListener("keydown", teclado);
    return () => {
      document.removeEventListener("mousedown", clicFuera);
      document.removeEventListener("keydown", teclado);
    };
  }, [abierto]);

  const actual = TEMAS.find((t) => t.id === tema) ?? TEMAS[0];

  return (
    <div ref={contenedor} className={`relative ${className}`}>
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="true"
        aria-expanded={abierto}
        aria-controls={menuId}
        title={`Tema: ${actual.nombre}`}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-white ring-1 ring-inset ring-white/20 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <PaletaIcon className="size-[18px]" />
        <span className="sr-only">Cambiar tema</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`size-3.5 opacity-80 transition-transform ${abierto ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {abierto ? (
        <div
          id={menuId}
          role="radiogroup"
          aria-label="Tema de la aplicación"
          className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-black/10 bg-white p-1.5 text-[#1f1c20] shadow-[0_16px_40px_-12px_rgba(20,0,5,0.45)]"
        >
          <p className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8b868e]">Tema</p>
          {TEMAS.map((opcion) => {
            const activo = tema === opcion.id;
            return (
              <button
                key={opcion.id}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => {
                  aplicarTema(opcion.id);
                  setTema(opcion.id);
                  setAbierto(false);
                  boton.current?.focus();
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ca1026]/40 ${
                  activo ? "bg-[#fde8eb] font-bold text-[#97091b]" : "font-medium hover:bg-[#f4eff1]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="size-4 shrink-0 rounded-full ring-1 ring-inset ring-black/15"
                  style={{ background: opcion.muestra }}
                />
                <span className="flex-1">{opcion.nombre}</span>
                {activo ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function PaletaIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 21a9 9 0 1 1 9-9c0 2.5-2 3.5-3.5 3.5H15a2 2 0 0 0-1.5 3.3c.4.5.5 1 .5 1.4 0 .5-.5.8-2 .8Z" />
      <circle cx="7.5" cy="10.5" r="1" fill="currentColor" />
      <circle cx="12" cy="7.5" r="1" fill="currentColor" />
      <circle cx="16.5" cy="10.5" r="1" fill="currentColor" />
    </svg>
  );
}
