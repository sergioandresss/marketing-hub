"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  Camera,
  Megaphone,
  MessageSquare,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";

type Cliente = {
  id: string;
  nombre: string;
  rubro: string;
};

type Publicacion = {
  id: string;
  clienteId: string;
  cliente: Cliente;
  titulo: string;
  canal: string;
  formato: string;
  copy: string;
  fecha: string;
  estado: "POR_REVISAR" | "CAMBIOS" | "APROBADO" | string;
  comentario: string;
};

type Lead = {
  id: string;
  nombre: string;
  email: string;
  empresa: string;
  servicio: string;
  mensaje: string;
  estado: string;
  creadoEn: string;
};

type HubData = {
  clientes: Cliente[];
  publicaciones: Publicacion[];
  leads: Lead[];
};

const ESTADO_INFO: Record<string, { label: string; style: string }> = {
  POR_REVISAR: {
    label: "Por revisar",
    style: "bg-[#D7FF2F] text-[#111111] border-[#111111]/15",
  },
  CAMBIOS: {
    label: "Con cambios",
    style: "bg-[#FFE4E6] text-[#9F1239] border-[#FDA4AF]",
  },
  APROBADO: {
    label: "Aprobado",
    style: "bg-[#111111] text-[#D7FF2F] border-[#111111]",
  },
};

export default function MarketingHubApp() {
  const [data, setData] = useState<HubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedClienteId, setSelectedClienteId] = useState<string>("ALL");
  const [draftComentarios, setDraftComentarios] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    null
  );

  const [showNuevaPub, setShowNuevaPub] = useState(false);
  const [nuevaPub, setNuevaPub] = useState({
    clienteId: "",
    titulo: "",
    canal: "Instagram",
    formato: "Reel",
    copy: "",
    fecha: "2026-12-20",
  });

  const [leadForm, setLeadForm] = useState({
    nombre: "",
    email: "",
    empresa: "",
    servicio: "Redes Sociales + Meta Ads",
    mensaje: "",
  });
  const [enviandoLead, setEnviandoLead] = useState(false);

  async function cargarDatos() {
    try {
      const res = await fetch("/api/hub", { cache: "no-store" });
      const json: HubData = await res.json();
      setData(json);
      if (json.clientes?.length > 0 && !nuevaPub.clienteId) {
        setNuevaPub((prev) => ({ ...prev, clienteId: json.clientes[0].id }));
      }
    } catch {
      setAviso({ tipo: "error", texto: "No se pudo conectar con la base de datos." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const publicacionesFiltradas = useMemo(() => {
    if (!data) return [];
    if (selectedClienteId === "ALL") return data.publicaciones;
    return data.publicaciones.filter((p) => p.clienteId === selectedClienteId);
  }, [data, selectedClienteId]);

  async function revisarPublicacion(
    id: string,
    action: "APPROVE" | "REQUEST_CHANGES"
  ) {
    setAviso(null);
    const comentario = draftComentarios[id] ?? "";
    const res = await fetch(`/api/pieces/${id}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, comentario }),
    });
    const json = await res.json();
    if (!res.ok) {
      setAviso({ tipo: "error", texto: json.error || "Error al actualizar." });
      return;
    }
    setDraftComentarios((prev) => ({ ...prev, [id]: "" }));
    setAviso({
      tipo: "ok",
      texto:
        action === "APPROVE"
          ? "¡Publicación aprobada!"
          : "Cambios solicitados y guardados en la base de datos.",
    });
    await cargarDatos();
  }

  async function crearPublicacion(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    const res = await fetch("/api/pieces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevaPub),
    });
    const json = await res.json();
    if (!res.ok) {
      setAviso({ tipo: "error", texto: json.error || "Error al crear." });
      return;
    }
    setShowNuevaPub(false);
    setNuevaPub((prev) => ({ ...prev, titulo: "", copy: "" }));
    setAviso({ tipo: "ok", texto: "Publicación agregada para revisión." });
    await cargarDatos();
  }

  async function enviarLead(e: React.FormEvent) {
    e.preventDefault();
    setEnviandoLead(true);
    setAviso(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(leadForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setAviso({ tipo: "error", texto: json.error || "Revisa tus datos." });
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
        texto: "¡Mensaje enviado! Ya quedó guardado en tu lista de Leads.",
      });
      await cargarDatos();
    } finally {
      setEnviandoLead(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#111111]">
      {/* NAVBAR EDITORIAL */}
      <header className="sticky top-0 z-30 bg-[#F5F3EE]/90 backdrop-blur border-b border-[#E5E2D9]">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <a href="#inicio" className="text-2xl font-extrabold tracking-tight flex items-center">
            Pulso<span className="text-[#9EE000] ml-0.5">.</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#444]">
            <a href="#inicio" className="text-[#111] border-b-2 border-[#D7FF2F] pb-0.5">
              Inicio
            </a>
            <a href="#servicios" className="hover:text-[#111] transition">
              Servicios
            </a>
            <a href="#portal" className="hover:text-[#111] transition">
              Portal Clientes
            </a>
            <a href="#leads" className="hover:text-[#111] transition">
              Leads ({data?.leads.length ?? 0})
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <a
              href="#contacto"
              className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#2a2a2a] transition"
            >
              Hablemos <ArrowRight className="w-4 h-4" />
            </a>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#444]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Disponible remoto
            </span>
          </div>
        </div>
      </header>

      {/* AVISO FLOTANTE */}
      {aviso && (
        <div className="max-w-6xl mx-auto px-5 pt-4">
          <div
            className={`px-4 py-3 rounded-2xl border text-sm font-medium flex items-center justify-between ${
              aviso.tipo === "ok"
                ? "bg-[#D7FF2F]/40 border-[#111111]/20 text-[#111111]"
                : "bg-rose-100 border-rose-300 text-rose-900"
            }`}
          >
            <span>{aviso.texto}</span>
            <button
              onClick={() => setAviso(null)}
              className="text-xs underline ml-4"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* HERO SECTION (INSPIRADO EN REFERENCIA) */}
      <section id="inicio" className="max-w-6xl mx-auto px-5 pt-10 pb-8">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Izquierda */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E5E2D9] text-xs font-semibold shadow-sm">
              <Zap className="w-3.5 h-3.5 text-[#9EE000] fill-[#D7FF2F]" />
              Marketing Digital & Estudio Creativo
            </div>

            <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-[1.02] text-[#111111]">
              Estrategia.
              <br />
              Contenido.
              <br />
              <span className="inline-flex flex-wrap items-baseline gap-2">
                <span>Real</span>
                <span className="relative inline-block italic font-extrabold px-2">
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-1 top-2 bg-[#D7FF2F] -rotate-1 rounded-md -z-10"
                  />
                  Crecimiento.
                </span>
              </span>
            </h1>

            <p className="text-[#4A4A4A] text-base sm:text-lg max-w-md leading-relaxed">
              Gestionamos tus redes sociales, pauta digital y contenido mensual con
              cercanía y orden. Ayudamos a marcas reales a crecer, conectar y vender.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href="#contacto"
                className="px-6 py-3.5 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#2b2b2b] transition shadow-sm"
              >
                Crezcamos Juntos <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#portal"
                className="inline-flex items-center gap-3 text-sm font-semibold text-[#111111] group"
              >
                <span className="w-11 h-11 rounded-full bg-white border border-[#111111]/20 flex items-center justify-center group-hover:bg-[#D7FF2F] transition">
                  <Play className="w-4 h-4 fill-[#111111]" />
                </span>
                <span className="leading-tight text-left">
                  Ver Portal
                  <br />
                  de Clientes
                </span>
              </a>
            </div>
          </div>

          {/* Derecha: Composición editorial con notas manuscritas */}
          <div className="lg:col-span-6 relative flex justify-center">
            <div className="relative w-full max-w-md">
              {/* Nota manuscrita izquierda */}
              <div
                style={{ fontFamily: "var(--font-hand), cursive" }}
                className="hidden sm:block absolute -left-8 top-4 z-10 text-xl leading-tight text-[#222] -rotate-6"
              >
                IDEAS
                <br />
                ADS
                <br />
                TRÁFICO
                <br />
                RESULTADOS
                <div className="text-2xl mt-1">↘</div>
              </div>

              {/* Nota manuscrita derecha */}
              <div
                style={{ fontFamily: "var(--font-hand), cursive" }}
                className="hidden sm:block absolute -right-4 top-6 z-10 text-xl leading-tight text-[#222] rotate-6 text-right"
              >
                Mismas metas.
                <br />
                Planes más grandes.
                <div className="text-2xl mt-1">:)</div>
              </div>

              {/* Mancha lima detrás */}
              <div className="absolute -right-2 top-20 w-44 h-44 bg-[#D7FF2F] rounded-[40%_60%_70%_30%/40%_50%_60%_50%] rotate-12 opacity-90" />

              {/* Tarjeta principal oscura estilo estudio */}
              <div className="relative z-10 rounded-[2rem] bg-[#141414] text-white p-7 shadow-xl border border-[#262626] overflow-hidden">
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-6">
                  <span className="px-2.5 py-1 rounded-full bg-white/10 text-white">
                    Campaña Activa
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

              {/* Nota de papel pegada abajo derecha */}
              <div
                style={{ fontFamily: "var(--font-hand), cursive" }}
                className="relative sm:absolute sm:-bottom-5 sm:-right-3 z-20 mt-3 sm:mt-0 bg-[#EFECE4] border border-[#DCD7CA] px-5 py-3 rounded-xl shadow-md rotate-3 text-xl leading-snug text-[#111111]"
              >
                Marketing hoy.
                <br />
                <span className="underline decoration-[#D7FF2F] decoration-4">
                  Oportunidades mañana.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BARRA DE 4 SERVICIOS */}
      <section id="servicios" className="max-w-6xl mx-auto px-5 py-6">
        <div className="bg-white/85 rounded-3xl border border-[#E5E2D9] p-6 sm:p-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6 shadow-sm">
          <div className="space-y-2 lg:border-r lg:border-[#ECE9E0] lg:pr-5">
            <div className="w-10 h-10 rounded-full bg-[#F5F3EE] flex items-center justify-center">
              <Camera className="w-5 h-5 text-[#111]" />
            </div>
            <h3 className="font-bold text-base">Redes Sociales</h3>
            <p className="text-xs text-[#555] leading-relaxed">
              Estrategia. Contenido. Comunidad con identidad propia.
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
              Mejores posiciones en Google y crecimiento duradero.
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

      {/* MÉTRICAS + MANCHA LIMA */}
      <section className="max-w-6xl mx-auto px-5 py-8">
        <div className="grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 grid grid-cols-3 gap-4 bg-white/70 rounded-3xl border border-[#E5E2D9] p-6">
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold">50+</p>
              <p className="text-xs text-[#555] mt-1">Marcas apoyadas</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold">3M+</p>
              <p className="text-xs text-[#555] mt-1">Audiencia alcanzada</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold">98%</p>
              <p className="text-xs text-[#555] mt-1">Clientes felices</p>
            </div>
          </div>

          <div className="md:col-span-5 flex items-center justify-center md:justify-end gap-4">
            <div className="bg-[#D7FF2F] px-7 py-5 rounded-[45%_55%_60%_40%/55%_45%_55%_45%] -rotate-3 shadow-sm">
              <p
                style={{ fontFamily: "var(--font-hand), cursive" }}
                className="text-3xl leading-none font-bold text-[#111]"
              >
                Ideas que
                <br />
                funcionan.
              </p>
            </div>
            <a
              href="#contacto"
              className="px-5 py-3.5 rounded-2xl bg-[#111111] text-white text-xs font-bold tracking-wide uppercase inline-flex items-center gap-2 -rotate-1 hover:rotate-0 transition"
            >
              Creemos algo grande <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* PORTAL DE CLIENTES & APROBACIONES (SIMPLE, CON BASE DE DATOS REAL) */}
      <section id="portal" className="max-w-6xl mx-auto px-5 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#555]">
              <Sparkles className="w-3.5 h-3.5 text-[#111]" />
              Portal de Clientes (En vivo)
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight mt-1">
              Aprueba tus publicaciones en 1 clic
            </h2>
            <p className="text-sm text-[#555]">
              Sin perder archivos por WhatsApp. Todo queda guardado en tu base de datos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedClienteId}
              onChange={(e) => setSelectedClienteId(e.target.value)}
              className="bg-white border border-[#D8D4C8] rounded-full px-4 py-2 text-sm font-medium"
            >
              <option value="ALL">Todos los clientes</option>
              {data?.clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowNuevaPub(!showNuevaPub)}
              className="px-4 py-2 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#2a2a2a]"
            >
              <Plus className="w-4 h-4" />
              Nueva publicación
            </button>
          </div>
        </div>

        {showNuevaPub && (
          <form
            onSubmit={crearPublicacion}
            className="p-6 rounded-3xl bg-white border border-[#111111]/20 shadow-sm space-y-4"
          >
            <h3 className="font-bold text-base">Agregar publicación para revisar</h3>
            <div className="grid sm:grid-cols-4 gap-3">
              <select
                value={nuevaPub.clienteId}
                onChange={(e) =>
                  setNuevaPub({ ...nuevaPub, clienteId: e.target.value })
                }
                className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                required
              >
                {data?.clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Título (ej. Reel Oferta)"
                value={nuevaPub.titulo}
                onChange={(e) =>
                  setNuevaPub({ ...nuevaPub, titulo: e.target.value })
                }
                className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                required
              />
              <select
                value={nuevaPub.canal}
                onChange={(e) =>
                  setNuevaPub({ ...nuevaPub, canal: e.target.value })
                }
                className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
              >
                <option>Instagram</option>
                <option>TikTok</option>
                <option>Meta Ads</option>
                <option>LinkedIn</option>
              </select>
              <input
                type="date"
                value={nuevaPub.fecha}
                onChange={(e) =>
                  setNuevaPub({ ...nuevaPub, fecha: e.target.value })
                }
                className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                required
              />
            </div>
            <textarea
              rows={3}
              placeholder="Texto o copy de la publicación..."
              value={nuevaPub.copy}
              onChange={(e) => setNuevaPub({ ...nuevaPub, copy: e.target.value })}
              className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNuevaPub(false)}
                className="px-4 py-2 rounded-full bg-[#EFECE4] text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#111111] text-white text-sm font-semibold"
              >
                Guardar publicación
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-[#555]">Cargando publicaciones...</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {publicacionesFiltradas.map((pub) => {
              const badge = ESTADO_INFO[pub.estado] ?? ESTADO_INFO.POR_REVISAR;
              return (
                <div
                  key={pub.id}
                  className="p-6 rounded-3xl bg-white border border-[#E5E2D9] shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#666]">
                          {pub.cliente.nombre} · {pub.canal} ({pub.formato})
                        </p>
                        <h3 className="text-lg font-bold mt-0.5">{pub.titulo}</h3>
                        <p className="text-xs text-[#666]">Fecha: {pub.fecha}</p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${badge.style}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="text-sm text-[#222] bg-[#F5F3EE] p-4 rounded-2xl border border-[#E8E4DA]">
                      {pub.copy}
                    </p>

                    {pub.comentario && (
                      <div className="text-xs bg-[#FAF8F4] px-3.5 py-2.5 rounded-xl border border-[#E5E2D9] text-[#333]">
                        <strong>Último comentario:</strong> {pub.comentario}
                      </div>
                    )}
                  </div>

                  {pub.estado !== "APROBADO" ? (
                    <div className="space-y-2.5 pt-3 border-t border-[#ECE9E0]">
                      <input
                        type="text"
                        placeholder="Escribe un comentario (obligatorio si pides cambios)"
                        value={draftComentarios[pub.id] ?? ""}
                        onChange={(e) =>
                          setDraftComentarios((prev) => ({
                            ...prev,
                            [pub.id]: e.target.value,
                          }))
                        }
                        className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => revisarPublicacion(pub.id, "APPROVE")}
                          className="flex-1 py-2 px-3 rounded-full bg-[#111111] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#2a2a2a]"
                        >
                          <Check className="w-3.5 h-3.5 text-[#D7FF2F]" />
                          Aprobar
                        </button>
                        <button
                          onClick={() =>
                            revisarPublicacion(pub.id, "REQUEST_CHANGES")
                          }
                          className="flex-1 py-2 px-3 rounded-full bg-[#F5F3EE] border border-[#111111]/20 text-[#111111] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#EAE6DC]"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Pedir cambios
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs font-semibold text-[#111] flex items-center gap-1.5 pt-3 border-t border-[#ECE9E0]">
                      <span className="w-5 h-5 rounded-full bg-[#D7FF2F] flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                      Lista para publicar
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* CONTACTO + LISTA SIMPLE DE LEADS */}
      <section id="contacto" className="max-w-6xl mx-auto px-5 py-10">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Formulario */}
          <form
            onSubmit={enviarLead}
            className="lg:col-span-6 p-7 rounded-3xl bg-white border border-[#E5E2D9] shadow-sm space-y-4"
          >
            <div>
              <h2 className="text-2xl font-extrabold">Trabajemos juntos</h2>
              <p className="text-xs text-[#555] mt-1">
                Cada mensaje que envíes aquí se guarda al instante en la tabla{" "}
                <code>Lead</code> de tu base de datos.
              </p>
            </div>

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
                placeholder="Empresa o marca"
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
              placeholder="Cuéntanos qué quieres lograr..."
              value={leadForm.mensaje}
              onChange={(e) =>
                setLeadForm({ ...leadForm, mensaje: e.target.value })
              }
              className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
            />

            <button
              type="submit"
              disabled={enviandoLead}
              className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#2a2a2a]"
            >
              <Send className="w-4 h-4 text-[#D7FF2F]" />
              {enviandoLead ? "Enviando..." : "Enviar solicitud"}
            </button>
          </form>

          {/* CRM simple */}
          <div
            id="leads"
            className="lg:col-span-6 p-7 rounded-3xl bg-[#141414] text-white space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">Prospectos recibidos (Leads)</h3>
                <p className="text-xs text-neutral-400">
                  Tabla simple para no perder ningún cliente potencial.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#D7FF2F] text-[#111111] text-xs font-bold">
                {data?.leads.length ?? 0} total
              </span>
            </div>

            <div className="space-y-3">
              {data?.leads.map((lead) => (
                <div
                  key={lead.id}
                  className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-sm">
                      {lead.nombre}{" "}
                      <span className="text-neutral-400 font-normal">
                        — {lead.empresa}
                      </span>
                    </p>
                    <p className="text-xs text-neutral-400">
                      {lead.email} · {lead.servicio}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 text-[#D7FF2F]">
                    {lead.estado}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="max-w-6xl mx-auto px-5 py-8 border-t border-[#E5E2D9] flex flex-wrap items-center justify-between gap-4 text-xs text-[#555]">
        <p
          style={{ fontFamily: "var(--font-hand), cursive" }}
          className="text-2xl text-[#111]"
        >
          Pulso Digital Studio
        </p>
        <p>Convierte tus metas en crecimiento real.</p>
        <p>100% Remoto · Web & App PWA</p>
      </footer>
    </div>
  );
}
