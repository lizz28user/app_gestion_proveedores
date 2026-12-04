import { LoginForm } from "./login-form";

/**
 * Propuestas de diseño del login (vista previa: /login?diseno=a|b|c).
 * Todas usan la foto del CD con el letrero completo y el mismo formulario.
 */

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
  { titulo: "Garita", texto: "Control de acceso y validación documental.", icono: GaritaIcon },
  { titulo: "Recepción", texto: "Calidad en descarga y contingencias.", icono: CajaIcon },
  { titulo: "Agendamiento", texto: "Citas, tiempos y flujo de andenes.", icono: CalendarioIcon },
];

const FOTO = "/brand/sira-fondo-cd.jpg";

/** Pie del panel: ubicación. */
function Ubicacion({ className = "" }: { className?: string }) {
  return (
    <p className={`flex items-center justify-center gap-2 text-xs text-white/60 ${className}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 text-[#F02615]">
        <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </svg>
      CD40 Punta Negra · Farmacias Peruanas
    </p>
  );
}

/** Logo SIRA + nombre del sistema + título + formulario. */
function BloqueAcceso({ grande = false }: { grande?: boolean }) {
  return (
    <>
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/sira-logo-cromo.png" alt="SIRA" className={grande ? "w-[56%] max-w-[230px]" : "w-[50%] max-w-[180px]"} />
        <p className="border-l-2 border-[#F02615] pl-3 text-[13px] font-semibold leading-snug text-white/90">
          Sistema Integral de Recepción y Abastecimiento
        </p>
      </div>
      <h1 className={`mt-8 font-extrabold tracking-tight text-white ${grande ? "text-[30px]" : "text-[24px]"}`}>
        Accede con tu usuario
      </h1>
      <p className="mt-1 text-sm text-white/60">Usa tu DNI y tu contraseña de SIRA.</p>
      <div className="mt-6">
        <LoginForm />
      </div>
    </>
  );
}

/** Tarjetas de los tres módulos. */
function Modulos({ claro = false }: { claro?: boolean }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {FUNCIONES.map((f) => {
        const Icono = f.icono;
        return (
          <li
            key={f.titulo}
            className={`flex items-center gap-3 rounded-2xl border p-3.5 ${
              claro ? "border-white/15 bg-white/[0.06]" : "border-white/20 bg-[#16181c]/70 backdrop-blur-sm"
            }`}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F02615] text-white">
              <Icono className="size-6" />
            </span>
            <span className="min-w-0">
              <span className="block text-base font-bold text-white">{f.titulo}</span>
              <span className="block text-[13px] leading-snug text-white/75">{f.texto}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Eslogan({ className = "" }: { className?: string }) {
  return (
    <h2 className={`font-extrabold italic leading-[1.05] tracking-tight text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.45)] ${className}`}>
      Cada entrega,
      <span className="ml-3 inline-block -skew-x-6 bg-[#E0230F] px-4 py-0.5 not-italic">bajo control.</span>
    </h2>
  );
}

function LogoFp({ className = "" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/logo-fp-blanco.svg" alt="Farmacias Peruanas" className={className} />
  );
}

function CurvaRoja({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 420 200" className={`pointer-events-none absolute left-0 top-0 ${className}`}>
      <path d="M0 0H380C330 46 238 100 128 122C74 133 32 154 0 182Z" fill="#E0230F" />
      <path d="M0 182C32 154 74 133 128 122C238 100 330 46 380 0H404C352 52 252 112 138 136C86 147 40 170 0 204Z" fill="#fff" opacity="0.92" />
    </svg>
  );
}

/* ─────────────── Definitivo · Foto + panel de vidrio a la derecha ─────────────── */

export function LoginVidrio() {
  return (
    <main className="relative isolate grid min-h-screen overflow-hidden bg-[#9f9ca0] lg:grid-cols-[minmax(0,1fr)_clamp(420px,31vw,520px)]">
      {/* Foto de ambiente a pantalla completa: es lo que se ve (difuminado) detrás del vidrio */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={FOTO} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full scale-110 object-cover object-[78%_40%]" />

      {/* Foto nítida: se ve completa a lo ancho; debajo, el piso continúa en gris */}
      <section className="relative isolate flex min-h-[44vh] flex-col overflow-hidden bg-[#9f9ca0] lg:min-h-screen">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={FOTO} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[20%_45%] lg:inset-x-0 lg:bottom-auto lg:h-auto" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[55%] bg-gradient-to-t from-[#14161a]/85 via-[#14161a]/35 to-transparent" />
        <CurvaRoja className="-z-10 w-[min(55vw,360px)] lg:w-[min(26vw,500px)]" />
        <LogoFp className="absolute left-5 top-4 h-10 sm:left-8 lg:left-10 lg:top-7 lg:h-[clamp(3rem,3.4vw,4.25rem)]" />

        <div className="mt-auto hidden flex-col gap-6 p-10 lg:flex">
          <Eslogan className="text-[clamp(2.2rem,3.2vw,3.6rem)]" />
          <div className="max-w-[min(100%,980px)]">
            <Modulos />
          </div>
        </div>
      </section>

      {/* Panel de vidrio claro */}
      <section
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.82) 55%, rgba(255,255,255,0.74) 100%)",
        }}
        className="relative flex flex-col justify-center border-t border-white/60 px-6 py-10 shadow-[inset_1px_0_0_rgba(255,255,255,0.7),-24px_0_60px_-30px_rgba(0,0,0,0.45)] backdrop-blur-2xl backdrop-saturate-150 sm:px-12 lg:border-l lg:border-t-0">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#E0230F] via-[#F02615] to-[#E0230F]/40" />
        <div className="mx-auto w-full max-w-[420px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/sira-logo-transparente.png"
            alt="SIRA · Sistema Integral de Recepción y Abastecimiento"
            className="mx-auto w-full max-w-[380px]"
          />
          <h1 className="mt-8 text-[30px] font-extrabold tracking-tight text-[#121316]">Accede con tu usuario</h1>
          <p className="mt-1 text-sm font-medium text-[#3d3f44]">Usa tu DNI y tu contraseña de SIRA.</p>
          <div className="mt-6">
            <LoginForm claro />
          </div>
        </div>
        <p className="mt-10 flex items-center justify-center gap-2 text-xs font-semibold text-[#3d3f44] lg:absolute lg:inset-x-0 lg:bottom-8 lg:mt-0">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 text-[#E0230F]">
            <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
            <circle cx="12" cy="9.5" r="2.5" />
          </svg>
          CD40 Punta Negra · Farmacias Peruanas
        </p>
      </section>
    </main>
  );
}

/* ───────────────────────── A · Pantalla dividida ───────────────────────── */

export function LoginDisenoA() {
  return (
    <main className="grid min-h-screen bg-[#14161a] lg:grid-cols-[minmax(0,1fr)_clamp(420px,32vw,540px)]">
      {/* Foto: se ve completa a lo ancho; debajo, el piso continúa en gris */}
      <section className="relative isolate flex min-h-[46vh] flex-col overflow-hidden bg-[#9f9ca0] lg:min-h-screen">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={FOTO} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[20%_45%] lg:inset-x-0 lg:bottom-auto lg:h-auto" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[55%] bg-gradient-to-t from-[#14161a]/90 via-[#14161a]/45 to-transparent" />
        <CurvaRoja className="-z-10 w-[min(55vw,360px)] lg:w-[min(26vw,500px)]" />
        <LogoFp className="absolute left-5 top-4 h-10 sm:left-8 lg:left-10 lg:top-7 lg:h-[clamp(3rem,3.4vw,4.25rem)]" />

        <div className="mt-auto hidden flex-col gap-6 p-10 lg:flex">
          <Eslogan className="text-[clamp(2.2rem,3.2vw,3.6rem)]" />
          <div className="max-w-[min(100%,980px)]">
            <Modulos />
          </div>
        </div>
      </section>

      {/* Panel de acceso fijo */}
      <section className="relative flex flex-col justify-center border-t-4 border-[#E0230F] px-6 py-10 sm:px-12 lg:border-l-4 lg:border-t-0">
        <div className="mx-auto w-full max-w-[420px]">
          <BloqueAcceso grande />
        </div>
        <Ubicacion className="mt-10 lg:absolute lg:inset-x-0 lg:bottom-8 lg:mt-0" />
      </section>
    </main>
  );
}

/* ─────────────────── B · Foto arriba, franja abajo ─────────────────── */

export function LoginDisenoB() {
  return (
    <main className="relative flex min-h-screen flex-col bg-[#14161a]">
      <section className="relative isolate h-[38vh] overflow-hidden sm:h-[46vh] lg:h-[58vh]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={FOTO} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[20%_40%] lg:object-[50%_38%]" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-[#14161a] to-transparent" />
        <CurvaRoja className="-z-10 w-[min(55vw,360px)] lg:w-[min(26vw,500px)]" />
        <LogoFp className="absolute left-5 top-4 h-10 sm:left-8 lg:left-10 lg:top-7 lg:h-[clamp(3rem,3.4vw,4.25rem)]" />
      </section>

      <section className="relative flex-1 border-t-4 border-[#E0230F]">
        <div className="mx-auto grid w-full max-w-[1600px] gap-8 px-5 py-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-12 lg:py-10">
          <div className="order-2 flex flex-col justify-center gap-7 lg:order-1">
            <Eslogan className="text-[clamp(2rem,3vw,3.4rem)]" />
            <Modulos claro />
            <Ubicacion className="justify-start" />
          </div>
          {/* El formulario sube y se apoya sobre la foto */}
          <div className="order-1 rounded-[28px] border border-white/15 bg-[#1c1e22] p-7 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)] lg:order-2 lg:-mt-[18vh]">
            <BloqueAcceso />
          </div>
        </div>
      </section>
    </main>
  );
}

/* ───────────────────────── C · Tarjeta centrada ───────────────────────── */

export function LoginDisenoC() {
  return (
    <main className="relative isolate flex min-h-screen flex-col items-center overflow-hidden bg-[#9f9ca0]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={FOTO} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[20%_45%] lg:inset-x-0 lg:bottom-auto lg:h-auto" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#14161a]/40 lg:bg-gradient-to-t lg:from-[#14161a]/80 lg:via-[#14161a]/10 lg:to-transparent" />
      <CurvaRoja className="-z-10 w-[min(55vw,360px)] lg:w-[min(26vw,500px)]" />
      <LogoFp className="absolute left-5 top-4 h-10 sm:left-8 lg:left-10 lg:top-7 lg:h-[clamp(3rem,3.4vw,4.25rem)]" />

      <div className="mt-24 w-full max-w-[440px] px-5 lg:mt-[22vw] [@media(min-width:1024px)_and_(max-height:820px)]:mt-[19vw]">
        <div className="rounded-[28px] border border-white/20 bg-[#1c1e22]/80 p-7 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)] backdrop-blur-lg">
          <BloqueAcceso />
        </div>
      </div>

      <div className="mt-auto flex w-full flex-col items-center gap-2 px-5 pb-6 pt-8 text-center">
        <Eslogan className="text-[clamp(1.6rem,2vw,2.2rem)]" />
        <Ubicacion />
      </div>
    </main>
  );
}
