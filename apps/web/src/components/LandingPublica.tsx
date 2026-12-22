"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Camera,
  Lock,
  Megaphone,
  Play,
  Search,
  Send,
  Zap,
} from "lucide-react";

export default function LandingPublica() {
  const [leadForm, setLeadForm] = useState({
    nombre: "",
    email: "",
    empresa: "",
    servicio: "Redes Sociales + Meta Ads",
    mensaje: "",
  });
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    null
  );
  const [siteConfig, setSiteConfig] = useState({
    marcaNombre: "Pulso",
    subtituloHero:
      "Gestionamos tus redes sociales, campañas pagadas y contenido mensual con cercanía y orden. Ayudamos a marcas reales a crecer, conectar y vender.",
    notaPapel: "Marketing hoy. Oportunidades mañana.",
    metrica1Valor: "50+",
    metrica1Texto: "Marcas apoyadas",
    metrica2Valor: "3M+",
    metrica2Texto: "Audiencia alcanzada",
    metrica3Valor: "98%",
    metrica3Texto: "Clientes satisfechos",
  });

  useEffect(() => {
    fetch("/api/site", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg) setSiteConfig((prev) => ({ ...prev, ...cfg }));
      })
      .catch(() => {});
  }, []);

  async function enviarSolicitud(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setAviso(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(leadForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setAviso({
          tipo: "error",
          texto: json.error || "Por favor revisa los campos ingresados.",
        });
        return;
      }
      setLeadForm({
        nombre: "",
        email: "",
        empresa: "",
        servicio: "Redes Sociales + Meta Ads",
        mensaje: "",
      });
      setAviso({
        tipo: "ok",
        texto:
          "¡Recibimos tu solicitud al instante! Nuestro equipo te responderá en menos de 24 horas.",
      });
    } catch {
      setAviso({
        tipo: "error",
        texto: "Ocurrió un problema al enviar tu mensaje. Intenta nuevamente.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#111111] flex flex-col">
      {/* NAVBAR PÚBLICA LIMPIA */}
      <header className="sticky top-0 z-30 bg-[#F5F3EE]/90 backdrop-blur border-b border-[#E5E2D9]">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <a
            href="#inicio"
            className="text-2xl font-extrabold tracking-tight flex items-center"
          >
            {siteConfig.marcaNombre}
            <span className="text-[#9EE000] ml-0.5">.</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#444]">
            <a href="#inicio" className="text-[#111] border-b-2 border-[#D7FF2F] pb-0.5">
              Inicio
            </a>
            <a href="#servicios" className="hover:text-[#111] transition">
              Servicios
            </a>
            <a href="#resultados" className="hover:text-[#111] transition">
              Resultados
            </a>
            <a href="#contacto" className="hover:text-[#111] transition">
              Contacto
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/portal"
              className="px-4 py-2 rounded-full border border-[#111111]/20 bg-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#EAE6DC] transition"
            >
              <Lock className="w-3.5 h-3.5" />
              Portal Clientes
            </Link>
            <a
              href="#contacto"
              className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#2a2a2a] transition"
            >
              Hablemos <ArrowRight className="w-4 h-4" />
            </a>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium text-[#444] ml-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Disponible remoto
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO EDITORIAL SIN SUPERPOSICIONES ACCIDENTALES */}
        <section id="inicio" className="max-w-6xl mx-auto px-5 pt-12 pb-10">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E5E2D9] text-xs font-semibold shadow-sm">
                <Zap className="w-3.5 h-3.5 text-[#9EE000] fill-[#D7FF2F]" />
                Marketing Digital & Estudio Creativo
              </div>

              <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-[1.03] text-[#111111]">
                Estrategia.
                <br />
                Contenido.
                <br />
                <span>Crecimiento </span>
                <span className="relative inline-block italic font-extrabold px-2">
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-1 top-2 bg-[#D7FF2F] -rotate-1 rounded-md -z-10"
                  />
                  Real.
                </span>
              </h1>

              <p className="text-[#4A4A4A] text-base sm:text-lg max-w-md leading-relaxed">
                {siteConfig.subtituloHero}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href="#contacto"
                  className="px-6 py-3.5 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#2b2b2b] transition shadow-sm"
                >
                  Crezcamos Juntos <ArrowRight className="w-4 h-4" />
                </a>

                <Link
                  href="/portal"
                  className="inline-flex items-center gap-3 text-sm font-semibold text-[#111111] group"
                >
                  <span className="w-11 h-11 rounded-full bg-white border border-[#111111]/20 flex items-center justify-center group-hover:bg-[#D7FF2F] transition">
                    <Play className="w-4 h-4 fill-[#111111]" />
                  </span>
                  <span className="leading-tight text-left">
                    Entrar al Portal
                    <br />
                    de Clientes
                  </span>
                </Link>
              </div>
            </div>

            {/* Composición derecha en grilla ordenada (sin recortes ni choques) */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between px-2">
                <span
                  style={{ fontFamily: "var(--font-hand), cursive" }}
                  className="text-xl text-[#222] -rotate-2"
                >
                  Ideas · Ads · Tráfico · Resultados ↘
                </span>
                <span
                  style={{ fontFamily: "var(--font-hand), cursive" }}
                  className="text-xl text-[#222] rotate-2"
                >
                  Mismas metas. Planes más grandes. :)
                </span>
              </div>

              <div className="relative">
                <div className="absolute -right-2 -top-3 w-36 h-36 bg-[#D7FF2F] rounded-[40%_60%_70%_30%/40%_50%_60%_50%] rotate-12 opacity-90" />

                <div className="relative z-10 rounded-[2rem] bg-[#141414] text-white p-8 shadow-xl border border-[#262626]">
                  <div className="flex items-center justify-between text-xs text-neutral-400 mb-6">
                    <span className="px-3 py-1 rounded-full bg-white/10 text-white font-medium">
                      Estudio Creativo
                    </span>
                    <span>+142% alcance orgánico</span>
                  </div>

                  <p className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                    BUEN MARKETING
                    <br />
                    CONSTRUYE
                    <br />
                    <span className="text-[#D7FF2F]">OPORTUNIDADES</span>
                    <br />
                    REALES.
                  </p>

                  <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-neutral-300">
                    <span>Contenido · Pauta · Estrategia</span>
                    <span className="text-[#D7FF2F] font-semibold">100% Remoto</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end px-2">
                <div
                  style={{ fontFamily: "var(--font-hand), cursive" }}
                  className="bg-white border border-[#E5E2D9] px-5 py-2.5 rounded-2xl shadow-sm rotate-1 text-xl text-[#111111]"
                >
                  {siteConfig.notaPapel}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BARRA DE 4 SERVICIOS */}
        <section id="servicios" className="max-w-6xl mx-auto px-5 py-6">
          <div className="bg-white rounded-3xl border border-[#E5E2D9] p-6 sm:p-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6 shadow-sm">
            <div className="space-y-2 lg:border-r lg:border-[#ECE9E0] lg:pr-5">
              <div className="w-10 h-10 rounded-full bg-[#F5F3EE] flex items-center justify-center">
                <Camera className="w-5 h-5 text-[#111]" />
              </div>
              <h3 className="font-bold text-base">Redes Sociales</h3>
              <p className="text-xs text-[#555] leading-relaxed">
                Estrategia, contenido visual y comunidad con identidad propia.
              </p>
            </div>

            <div className="space-y-2 lg:border-r lg:border-[#ECE9E0] lg:pr-5">
              <div className="w-10 h-10 rounded-full bg-[#F5F3EE] flex items-center justify-center">
                <Megaphone className="w-5 h-5 text-[#111]" />
              </div>
              <h3 className="font-bold text-base">Pauta Digital (Ads)</h3>
              <p className="text-xs text-[#555] leading-relaxed">
                Campañas segmentadas en Meta y Google con retorno medible.
              </p>
            </div>

            <div className="space-y-2 lg:border-r lg:border-[#ECE9E0] lg:pr-5">
              <div className="w-10 h-10 rounded-full bg-[#F5F3EE] flex items-center justify-center">
                <Search className="w-5 h-5 text-[#111]" />
              </div>
              <h3 className="font-bold text-base">SEO & Posicionamiento</h3>
              <p className="text-xs text-[#555] leading-relaxed">
                Mejores posiciones en Google y crecimiento orgánico duradero.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-10 h-10 rounded-full bg-[#F5F3EE] flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-[#111]" />
              </div>
              <h3 className="font-bold text-base">Estrategia Digital</h3>
              <p className="text-xs text-[#555] leading-relaxed">
                Decisiones basadas en datos reales, sin relleno técnico.
              </p>
            </div>
          </div>
        </section>

        {/* MÉTRICAS + MANCHA LIMA ALINEADAS EN GRILLA DE 12 COLUMNAS */}
        <section id="resultados" className="max-w-6xl mx-auto px-5 py-8">
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-3 gap-4 bg-white rounded-3xl border border-[#E5E2D9] p-7 items-center">
              <div>
                <p className="text-3xl sm:text-4xl font-extrabold">
                  {siteConfig.metrica1Valor}
                </p>
                <p className="text-xs text-[#555] mt-1">{siteConfig.metrica1Texto}</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-extrabold">
                  {siteConfig.metrica2Valor}
                </p>
                <p className="text-xs text-[#555] mt-1">{siteConfig.metrica2Texto}</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-extrabold">
                  {siteConfig.metrica3Valor}
                </p>
                <p className="text-xs text-[#555] mt-1">{siteConfig.metrica3Texto}</p>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E5E2D9] p-6 flex items-center justify-between gap-4">
              <div className="bg-[#D7FF2F] px-6 py-4 rounded-[45%_55%_60%_40%/55%_45%_55%_45%] -rotate-2">
                <p
                  style={{ fontFamily: "var(--font-hand), cursive" }}
                  className="text-2xl leading-none font-bold text-[#111]"
                >
                  Ideas que
                  <br />
                  funcionan.
                </p>
              </div>

              <a
                href="#contacto"
                className="px-5 py-3.5 rounded-full bg-[#111111] text-white text-xs font-bold tracking-wide uppercase inline-flex items-center gap-2 hover:bg-[#2a2a2a] transition shrink-0"
              >
                Creemos algo grande <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* FORMULARIO DE CONTACTO COMERCIAL (SIN JERGAS TÉCNICAS NI DATOS PRIVADOS) */}
        <section id="contacto" className="max-w-6xl mx-auto px-5 py-10">
          <div className="grid lg:grid-cols-12 gap-8 items-center bg-white rounded-3xl border border-[#E5E2D9] p-7 sm:p-10 shadow-sm">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#D7FF2F]">
                Hablemos de tu marca
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight">
                ¿Listo para ordenar y escalar tu marketing?
              </h2>
              <p className="text-sm text-[#555] leading-relaxed">
                Cuéntanos qué necesitas y te enviamos una propuesta clara, con
                calendario de contenidos, objetivos reales y acceso a nuestro portal
                exclusivo de aprobaciones.
              </p>
              <div className="pt-2 space-y-1.5 text-xs text-[#444]">
                <p>✓ Respuesta en menos de 24 horas hábiles</p>
                <p>✓ Portal privado para aprobar tus piezas en 1 clic</p>
                <p>✓ Reportes mensuales claros, sin tecnicismos</p>
              </div>
            </div>

            <form onSubmit={enviarSolicitud} className="lg:col-span-7 space-y-4">
              {aviso && (
                <div
                  className={`px-4 py-3 rounded-2xl border text-sm font-medium ${
                    aviso.tipo === "ok"
                      ? "bg-[#D7FF2F]/40 border-[#111111]/20 text-[#111111]"
                      : "bg-rose-100 border-rose-300 text-rose-900"
                  }`}
                >
                  {aviso.texto}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Tu nombre"
                  value={leadForm.nombre}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, nombre: e.target.value })
                  }
                  className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                  required
                />
                <input
                  type="email"
                  placeholder="Tu correo"
                  value={leadForm.email}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, email: e.target.value })
                  }
                  className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Empresa o emprendimiento"
                  value={leadForm.empresa}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, empresa: e.target.value })
                  }
                  className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                  required
                />
                <select
                  value={leadForm.servicio}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, servicio: e.target.value })
                  }
                  className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option>Redes Sociales + Meta Ads</option>
                  <option>Solo Contenido & Reels</option>
                  <option>SEO & Estrategia Digital</option>
                </select>
              </div>

              <textarea
                rows={3}
                placeholder="Cuéntanos brevemente tu meta para los próximos meses..."
                value={leadForm.mensaje}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, mensaje: e.target.value })
                }
                className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
              />

              <button
                type="submit"
                disabled={enviando}
                className="w-full py-3.5 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#2a2a2a] transition"
              >
                <Send className="w-4 h-4 text-[#D7FF2F]" />
                {enviando ? "Enviando..." : "Solicitar propuesta"}
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* FOOTER LIMPIO */}
      <footer className="max-w-6xl w-full mx-auto px-5 py-8 border-t border-[#E5E2D9] flex flex-wrap items-center justify-between gap-4 text-xs text-[#555]">
        <p
          style={{ fontFamily: "var(--font-hand), cursive" }}
          className="text-2xl text-[#111]"
        >
          Pulso Digital Studio
        </p>
        <p>Convierte tus metas en crecimiento real.</p>
        <div className="flex items-center gap-4">
          <Link href="/portal" className="hover:text-[#111] underline">
            Portal Clientes
          </Link>
          <Link href="/admin" className="hover:text-[#111] underline">
            Acceso Agencia
          </Link>
        </div>
      </footer>
    </div>
  );
}
