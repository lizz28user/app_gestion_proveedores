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
    <div className="flex min-h-screen flex-col bg-[#f6f4f5]">
      {/* Franja de marca: la misma de toda la app y de los reportes */}
      <header className="barra-fp flex h-[60px] shrink-0 items-center gap-5 px-5 text-white sm:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-fp-blanco.svg" alt="Farmacias Peruanas" className="h-[34px] w-auto" />
        <p className="text-[17px] font-extrabold tracking-[-0.02em] sm:text-[19px]">SIRA · Punta Negra</p>
      </header>

      <main className="mx-auto grid w-full max-w-[1180px] flex-1 items-center gap-6 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
        {/* Foto del centro de distribución con el eslogan */}
        <section className="order-2 flex flex-col gap-5 lg:order-1">
          <div className="relative overflow-hidden rounded-[14px] border border-[#e8e3e6] bg-[#e8e3e6] shadow-[0_4px_14px_rgba(42,10,16,0.04)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/sira-fondo-cd.jpg"
              alt=""
              className="h-[220px] w-full object-cover object-[18%_50%] sm:h-[300px] lg:h-[360px]"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(31,28,32,0.7)_0%,rgba(31,28,32,0)_55%)]" />
            <h2 className="absolute bottom-5 left-6 text-[clamp(1.6rem,2.6vw,2.6rem)] font-extrabold leading-[1.1] tracking-tight text-white">
              Cada entrega, <span className="text-[#ffd0d6]">bajo control.</span>
            </h2>
          </div>

          <ul className="grid grid-cols-1 gap-3 xl:grid-cols-3">
            {FUNCIONES.map((f) => {
              const Icono = f.icono;
              return (
                <li
                  key={f.titulo}
                  className="relative flex min-w-0 gap-3 overflow-hidden rounded-[14px] border border-[#e8e3e6] bg-white p-4 shadow-[0_4px_14px_rgba(42,10,16,0.04)]"
                >
                  <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#ca1026]" />
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#ca1026]/10 text-[#ca1026]">
                    <Icono className="size-6" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[15px] font-extrabold text-[#1f1c20]">{f.titulo}</span>
                    <span className="mt-0.5 text-[12.5px] leading-snug text-[#5d5961]">{f.texto}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Panel de acceso */}
        <section className="relative order-1 mx-auto w-full max-w-[400px] overflow-hidden rounded-[14px] border border-[#e8e3e6] bg-white p-6 shadow-[0_4px_14px_rgba(42,10,16,0.06)] sm:p-8 lg:order-2">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#ca1026]" />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/sira-logo-transparente.png"
            alt="SIRA · Sistema Integral de Recepción y Abastecimiento"
            className="mx-auto w-full max-w-[260px]"
          />

          <h1 className="mt-5 text-[22px] font-extrabold tracking-tight text-[#1f1c20]">
            Accede con tu usuario
          </h1>

          <div className="mt-4">
            <LoginForm claro />
          </div>
        </section>
      </main>

      <footer className="barra-fp px-5 py-3 text-center text-xs font-semibold text-white/90 sm:px-8">
        © {new Date().getFullYear()} Farmacias Peruanas · Plataforma de recepción · Punta Negra
      </footer>
    </div>
  );
}
