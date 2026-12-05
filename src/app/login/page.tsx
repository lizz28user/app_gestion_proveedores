import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { LoginDisenoA, LoginDisenoB, LoginDisenoC, LoginVidrio } from "./disenos";


export const metadata: Metadata = {
  title: "Iniciar sesión",
  description:
    "SIRA, Sistema Integral de Recepción y Abastecimiento de Farmacias Peruanas · Punta Negra.",
};

type IconoProps = { className?: string };

function GaritaIcon({ className }: IconoProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M6 42V22l8-5 8 5v20M6 42h16M10 42V30h8v12" />
      <path d="M28 42V26h12v16M24 42h20" />
      <path d="M8 16 40 8M36 9l-1.5 5" />
    </svg>
  );
}

function CajaIcon({ className }: IconoProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="m24 6 16 8v20L24 42 8 34V14l16-8Z" />
      <path d="m8 14 16 8 16-8M24 22v20M16 10l16 8" />
    </svg>
  );
}

function CalendarioIcon({ className }: IconoProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M38 24V12a3 3 0 0 0-3-3H11a3 3 0 0 0-3 3v26a3 3 0 0 0 3 3h13M14 6v6M32 6v6M8 18h30" />
      <circle cx="35" cy="35" r="8" />
      <path d="M35 31v4.5l3 1.5" />
    </svg>
  );
}

const FUNCIONES = [
  {
    titulo: "Garita",
    texto: "Control de acceso y validación documental corporativa.",
    icono: GaritaIcon,
  },
  {
    titulo: "Recepción",
    texto: "Control de calidad en descarga y gestión de contingencias.",
    icono: CajaIcon,
  },
  {
    titulo: "Agendamiento",
    texto: "Sincronización de tiempos y optimización de flujos de trabajo.",
    icono: CalendarioIcon,
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Vista previa de propuestas de diseño: /login?diseno=a|b|c
  const { diseno } = await searchParams;
  if (diseno === "a") return <LoginDisenoA />;
  if (diseno === "b") return <LoginDisenoB />;
  if (diseno === "c") return <LoginDisenoC />;
  if (diseno === "columna") return <LoginVidrio />;

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* Mitad de marca: el mismo degradado guinda → rojo de la cabecera */}
      <section className="barra-fp relative flex flex-col justify-between gap-6 overflow-hidden px-6 py-6 text-white lg:gap-10 sm:px-10 lg:px-14 lg:py-12">
        <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-white/[0.06]" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-black/[0.12]" />

        <div className="relative flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-fp-blanco.svg" alt="Farmacias Peruanas" className="h-10 w-auto sm:h-12" />
          <span className="h-8 w-px bg-white/30" aria-hidden="true" />
          <span className="text-[17px] font-extrabold tracking-[-0.02em]">SIRA · Punta Negra</span>
        </div>

        <div className="relative max-w-xl">
          <h2 className="text-[clamp(2rem,3.6vw,3.25rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">
            Cada entrega,
            <br />
            bajo control.
          </h2>
          <p className="mt-4 hidden max-w-md text-[15px] leading-relaxed text-white/80 sm:block">
            Sistema Integral de Recepción y Abastecimiento del centro de distribución.
          </p>
        </div>

        <ul className="relative hidden gap-3 lg:grid xl:grid-cols-3">
          {FUNCIONES.map((f) => {
            const Icono = f.icono;
            return (
              <li key={f.titulo} className="flex gap-3 rounded-[14px] bg-white/[0.08] p-4 ring-1 ring-inset ring-white/15">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icono className="size-6" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-[15px] font-extrabold">{f.titulo}</span>
                  <span className="mt-0.5 text-[12.5px] leading-snug text-white/75">{f.texto}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Mitad del formulario */}
      <section className="flex flex-col bg-[#f6f4f5]">
        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[380px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/sira-logo-transparente.png"
              alt="SIRA · Sistema Integral de Recepción y Abastecimiento"
              className="w-full max-w-[240px]"
            />
            <h1 className="mt-6 text-[24px] font-extrabold tracking-[-0.02em] text-[#1f1c20]">
              Accede con tu usuario
            </h1>
            <p className="mt-1 text-sm text-[#5d5961]">Ingresa con tu usuario y contraseña.</p>
            <div className="mt-6">
              <LoginForm claro />
            </div>
          </div>
        </div>
        <footer className="px-6 py-4 text-center text-xs text-[#8b868e] sm:px-10">
          © {new Date().getFullYear()} Farmacias Peruanas · Plataforma de recepción · Punta Negra
        </footer>
      </section>
    </div>
  );
}
