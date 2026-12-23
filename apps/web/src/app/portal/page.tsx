"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Image as ImageIcon,
  MessageSquare,
  Plus,
} from "lucide-react";
import {
  BarraSesion,
  brandStyle,
  MarcaPortal,
  PantallaBloqueada,
  PantallaCargando,
  useSesion,
  type SesionAgencia,
  type SesionUsuario,
} from "@/lib/useSesion";

type Cliente = {
  id: string;
  nombre: string;
  rubro: string;
  activo: boolean;
};

type Publicacion = {
  id: string;
  clienteId: string;
  cliente: Cliente;
  titulo: string;
  canal: string;
  formato: string;
  mediaUrl: string;
  copy: string;
  fecha: string;
  estado: "POR_REVISAR" | "CAMBIOS" | "APROBADO" | string;
  comentario: string;
};

type EstadoBadge = {
  label: string;
  className: string;
  inlineStyle?: React.CSSProperties;
};

// Los badges que son acento de marca usan var(--brand-secondary) /
// var(--brand-primary) por estilo inline; el de CAMBIOS mantiene su rojo.
const ESTADO_INFO: Record<string, EstadoBadge> = {
  POR_REVISAR: {
    label: "Por revisar",
    className: "border-[#111111]/15",
    inlineStyle: {
      backgroundColor: "var(--brand-secondary)",
      color: "var(--brand-primary)",
    },
  },
  CAMBIOS: {
    label: "Con cambios",
    className: "bg-[#FFE4E6] text-[#9F1239] border-[#FDA4AF]",
  },
  APROBADO: {
    label: "Aprobado",
    className: "border-transparent",
    inlineStyle: {
      backgroundColor: "var(--brand-primary)",
      color: "var(--brand-secondary)",
    },
  },
};

export default function PortalClientesPage() {
  const sesion = useSesion("/portal");
  const [bloqueo, setBloqueo] = useState<string | null>(null);

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [publicaciones, setPublicaciones] = useState<Publicacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClienteId, setSelectedClienteId] = useState<string>("ALL");
  const [selectedEstado, setSelectedEstado] = useState<string>("ALL");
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
    mediaUrl: "",
    copy: "",
    fecha: "2026-12-20",
  });

  async function cargarDatos() {
    setLoading(true);
    try {
      const res = await fetch("/api/hub", { cache: "no-store" });
      if (res.status === 403) {
        const json = await res.json().catch(() => ({}));
        setBloqueo(json.error || "El acceso de tu cuenta está pausado.");
        return;
      }
      if (res.status === 401) {
        window.location.assign("/login?next=/portal");
        return;
      }
      const json = await res.json();
      setClientes(json.clientes ?? []);
      setPublicaciones(json.publicaciones ?? []);
      if (json.clientes?.length > 0 && !nuevaPub.clienteId) {
        setNuevaPub((prev) => ({ ...prev, clienteId: json.clientes[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (sesion.fase === "ok") {
      cargarDatos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion.fase]);

  const publicacionesFiltradas = useMemo(() => {
    return publicaciones.filter((p) => {
      const okCliente =
        selectedClienteId === "ALL" || p.clienteId === selectedClienteId;
      const okEstado = selectedEstado === "ALL" || p.estado === selectedEstado;
      return okCliente && okEstado;
    });
  }, [publicaciones, selectedClienteId, selectedEstado]);

  async function revisarPublicacion(
    id: string,
    action: "APPROVE" | "REQUEST_CHANGES"
  ) {
    setAviso(null);
    const comentario = draftComentarios[id] ?? "";
    // Validación en frontend: pedir cambios exige un comentario (evita el 400).
    if (action === "REQUEST_CHANGES" && comentario.trim().length < 3) {
      setAviso({
        tipo: "error",
        texto: "Escribe un comentario explicando qué cambios necesitas.",
      });
      return;
    }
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
          : "Cambios solicitados correctamente.",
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
    setNuevaPub((prev) => ({ ...prev, titulo: "", mediaUrl: "", copy: "" }));
    setAviso({ tipo: "ok", texto: "Publicación enviada a revisión." });
    await cargarDatos();
  }

  // Bloqueo por suscripción: desde /api/auth/me o desde /api/hub (403).
  if (sesion.fase === "bloqueada") {
    return <PantallaBloqueada mensaje={sesion.mensaje} />;
  }
  if (bloqueo) {
    return <PantallaBloqueada mensaje={bloqueo} />;
  }
  if (sesion.fase === "cargando") {
    return <PantallaCargando />;
  }

  const usuario: SesionUsuario = sesion.user;
  const agencia: SesionAgencia = sesion.agency;

  return (
    <div
      className="min-h-screen bg-[#F5F3EE] text-[#111111]"
      style={brandStyle(agencia)}
    >
      <div className="bg-[var(--brand-primary)] text-white text-xs py-2 px-4 text-center">
        Portal Privado de Clientes · Revisa y aprueba tus piezas
      </div>

      <header className="bg-[#F5F3EE]/90 backdrop-blur border-b border-[#E5E2D9] sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-[#E5E2D9] inline-flex items-center gap-1 hover:bg-[#EAE6DC]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Inicio
            </Link>
            <MarcaPortal agency={agencia} fallback="Portal de Aprobaciones" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedClienteId}
              onChange={(e) => setSelectedClienteId(e.target.value)}
              className="bg-white border border-[#D8D4C8] rounded-full px-4 py-2 text-sm font-medium"
            >
              <option value="ALL">Todos los clientes</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>

            <select
              value={selectedEstado}
              onChange={(e) => setSelectedEstado(e.target.value)}
              className="bg-white border border-[#D8D4C8] rounded-full px-4 py-2 text-sm font-medium"
            >
              <option value="ALL">Todos los estados</option>
              <option value="POR_REVISAR">Por revisar</option>
              <option value="CAMBIOS">Con cambios</option>
              <option value="APROBADO">Aprobado</option>
            </select>

            <button
              onClick={() => setShowNuevaPub(!showNuevaPub)}
              className="px-4 py-2 rounded-full bg-[var(--brand-primary)] text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              Nueva publicación
            </button>

            <BarraSesion user={usuario} />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-6">
        {aviso && (
          <div
            className={`px-4 py-3 rounded-2xl border text-sm font-medium flex items-center justify-between ${
              aviso.tipo === "ok"
                ? "bg-[#D7FF2F]/40 border-[#111111]/20 text-[#111111]"
                : "bg-rose-100 border-rose-300 text-rose-900"
            }`}
          >
            <span>{aviso.texto}</span>
            <button onClick={() => setAviso(null)} className="text-xs underline">
              Cerrar
            </button>
          </div>
        )}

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
                {clientes.map((c) => (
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

            <input
              type="url"
              placeholder="URL de imagen o video de vista previa (opcional)"
              value={nuevaPub.mediaUrl}
              onChange={(e) =>
                setNuevaPub({ ...nuevaPub, mediaUrl: e.target.value })
              }
              className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
            />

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
          <div className="grid md:grid-cols-2 gap-6" aria-busy="true">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-56 rounded-3xl bg-white border border-[#E5E2D9] animate-pulse"
              />
            ))}
          </div>
        ) : publicacionesFiltradas.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D8D4C8] bg-white/60 px-6 py-14 text-center">
            <div className="w-12 h-12 rounded-full bg-[#F5F3EE] border border-[#E5E2D9] flex items-center justify-center mx-auto mb-3">
              <ImageIcon className="w-5 h-5 text-[#777]" />
            </div>
            <h3 className="text-base font-bold">Aún no hay piezas para revisar</h3>
            <p className="text-sm text-[#555] mt-1">
              Cuando la agencia cargue publicaciones, aparecerán aquí para que las
              apruebes o solicites cambios. También puedes crear una con “Nueva
              publicación”.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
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
                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${badge.className}`}
                        style={badge.inlineStyle}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {/* BLOQUE MULTIMEDIA DE VISTA PREVIA */}
                    {pub.mediaUrl ? (
                      <div className="relative rounded-2xl overflow-hidden border border-[#E5E2D9] bg-[#F5F3EE]">
                        <img
                          src={pub.mediaUrl}
                          alt={pub.titulo}
                          className="w-full h-48 object-cover"
                        />
                        <a
                          href={pub.mediaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="absolute bottom-2.5 right-2.5 px-3 py-1 rounded-full bg-[#111111]/85 text-white text-[11px] font-medium inline-flex items-center gap-1 hover:bg-[#111111]"
                        >
                          Ver archivo <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ) : (
                      <div className="h-32 rounded-2xl border border-dashed border-[#D8D4C8] bg-[#F5F3EE] flex flex-col items-center justify-center text-xs text-[#666] gap-1">
                        <ImageIcon className="w-5 h-5" />
                        <span>Sin archivo multimedia adjunto</span>
                      </div>
                    )}

                    <p className="text-sm text-[#222] bg-[#F5F3EE] p-4 rounded-2xl border border-[#E8E4DA]">
                      {pub.copy}
                    </p>

                    {pub.comentario && (
                      <div className="text-xs bg-[#FAF8F4] px-3.5 py-2.5 rounded-xl border border-[#E5E2D9] text-[#333]">
                        <strong>Último comentario:</strong> {pub.comentario}
                      </div>
                    )}
                  </div>

                  {!pub.cliente.activo ? (
                    <div className="text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                      Cuenta pausada por mensualidad pendiente. Contacta a la agencia
                      para reactivar aprobaciones.
                    </div>
                  ) : pub.estado !== "APROBADO" ? (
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
                          className="flex-1 py-2 px-3 rounded-full bg-[var(--brand-primary)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90"
                        >
                          <Check className="w-3.5 h-3.5 text-[var(--brand-secondary)]" />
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
      </main>
    </div>
  );
}
