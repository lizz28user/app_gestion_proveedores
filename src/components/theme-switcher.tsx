"use client";

import { useEffect, useState } from "react";
import { TEMA_POR_DEFECTO, TEMA_STORAGE_KEY, type TemaFp } from "@/lib/tema";

const TEMAS: { id: TemaFp; nombre: string; muestra: string }[] = [
  { id: "blanco", nombre: "Blanco", muestra: "#f6f4f5" },
  { id: "gris", nombre: "Gris", muestra: "#b9bbbf" },
  { id: "negro", nombre: "Negro", muestra: "#1b1c23" },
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

/** Selector de tema: tres muestras de color, pensado para ir sobre la franja roja del encabezado. */
export function ThemeSwitcher({ className = "" }: { className?: string }) {
  const [tema, setTema] = useState<TemaFp>(TEMA_POR_DEFECTO);

  useEffect(() => {
    const clases = document.documentElement.classList;
    setTema(TEMAS.find((t) => clases.contains(`theme-${t.id}`))?.id ?? TEMA_POR_DEFECTO);
  }, []);

  return (
    <div
      role="radiogroup"
      aria-label="Tema de la aplicación"
      className={`inline-flex items-center gap-1 rounded-xl bg-white/10 p-1 ring-1 ring-inset ring-white/20 ${className}`}
    >
      {TEMAS.map((opcion) => {
        const activo = tema === opcion.id;
        return (
          <button
            key={opcion.id}
            type="button"
            role="radio"
            aria-checked={activo}
            title={`Tema ${opcion.nombre}`}
            onClick={() => {
              aplicarTema(opcion.id);
              setTema(opcion.id);
            }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              activo ? "bg-white/20 text-white" : "text-white/70 hover:text-white"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-3.5 rounded-full border ${activo ? "border-white ring-2 ring-white/40" : "border-white/50"}`}
              style={{ background: opcion.muestra }}
            />
            <span className="hidden 2xl:inline">{opcion.nombre}</span>
          </button>
        );
      })}
    </div>
  );
}
