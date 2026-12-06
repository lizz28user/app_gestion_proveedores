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
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#2a0209] text-white">
      {/* Foto del centro de distribución a pantalla completa, con un acercamiento lento */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-20 h-[46vh] overflow-hidden lg:inset-0 lg:h-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/sira-fondo-cd.jpg"
          alt=""
          className="login-foto h-full w-full object-cover object-[30%_40%] lg:object-[50%_32%]"
        />
      </div>

      {/* Velo en los tonos de la cabecera: guinda abajo y a la izquierda, la fachada queda a la vista */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[46vh] bg-[linear-gradient(180deg,rgba(42,2,9,0.55)_0%,rgba(42,2,9,0)_30%,rgba(58,3,13,0.65)_75%,#2a0209_100%)] lg:inset-0 lg:h-auto lg:bg-[linear-gradient(180deg,rgba(42,2,9,0.6)_0%,rgba(42,2,9,0)_22%,rgba(42,2,9,0)_42%,rgba(74,4,16,0.82)_72%,rgba(42,2,9,0.96)_100%),linear-gradient(90deg,rgba(74,4,16,0.55)_0%,rgba(74,4,16,0)_45%)]"
      />

      {/* Marca */}
      <header className="flex items-center gap-4 px-5 pt-5 sm:px-10 sm:pt-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-fp-blanco.svg" alt="Farmacias Peruanas" className="h-9 w-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)] sm:h-11" />
        <span aria-hidden="true" className="h-8 w-px bg-white/40" />
        <span className="text-[15px] font-extrabold tracking-[-0.01em] drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)] sm:text-[17px]">
          SIRA · Punta Negra
        </span>
      </header>

      <main className="flex flex-1 flex-col gap-8 px-5 pb-8 pt-[22vh] sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:pb-12 lg:pt-0">
        {/* Mensaje y módulos */}
        <section className="order-2 max-w-2xl lg:order-1">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] ring-1 ring-inset ring-white/25 backdrop-blur-sm">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#ffd0d6]" />
            Centro de distribución Punta Negra
          </p>
          <h2 className="mt-4 text-[clamp(2.2rem,4.6vw,4.25rem)] font-extrabold leading-[1.02] tracking-[-0.03em] [text-shadow:0_4px_24px_rgba(0,0,0,0.35)]">
            Cada entrega,
            <br />
            <span className="bg-gradient-to-r from-white to-[#ffc2cb] bg-clip-text text-transparent">bajo control.</span>
          </h2>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/85 sm:text-base">
            Citas, llegadas y recepción de proveedores en un solo lugar, en tiempo real.
          </p>

          <ul className="mt-7 grid gap-3 sm:grid-cols-3">
            {FUNCIONES.map((f) => {
              const Icono = f.icono;
              return (
                <li
                  key={f.titulo}
                  className="group flex gap-3 rounded-2xl bg-white/[0.09] p-4 ring-1 ring-inset ring-white/20 backdrop-blur-md transition-colors duration-200 hover:bg-white/[0.16]"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ca1026] to-[#4a0410] ring-1 ring-inset ring-white/25">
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

        {/* Tarjeta de acceso */}
        <section className="relative order-1 w-full max-w-[400px] self-center overflow-hidden rounded-[22px] bg-white p-7 text-[#1f1c20] shadow-[0_30px_80px_-20px_rgba(20,0,5,0.75)] ring-1 ring-black/5 sm:p-8 lg:order-2 lg:shrink-0 lg:self-end">
          <span aria-hidden="true" className="barra-fp absolute inset-x-0 top-0 h-1.5" />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/sira-logo-transparente.png"
            alt="SIRA · Sistema Integral de Recepción y Abastecimiento"
            className="w-full max-w-[220px]"
          />
          <h1 className="mt-5 text-[24px] font-extrabold tracking-[-0.02em]">Accede a SIRA</h1>
          <p className="mt-1 text-sm text-[#5d5961]">Ingresa con tu usuario y contraseña.</p>

          <div className="mt-6">
            <LoginForm claro />
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 border-t border-[#e8e3e6] pt-4 text-xs text-[#8b868e]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 text-[#ca1026]">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Acceso solo para personal autorizado
          </p>
        </section>
      </main>

      <footer className="px-5 pb-5 text-xs text-white/60 sm:px-10">
        © {new Date().getFullYear()} Farmacias Peruanas · Plataforma de recepción
      </footer>
    </div>
  );
}
