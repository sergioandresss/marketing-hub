"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Plus,
} from "lucide-react";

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

export default function PortalClientesPage() {
  const [autenticado, setAutenticado] = useState(false);
  const [pin, setPin] = useState("");
  const [errorLogin, setErrorLogin] = useState("");

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [publicaciones, setPublicaciones] = useState<Publicacion[]>([]);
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
    mediaUrl: "",
    copy: "",
    fecha: "2026-12-20",
  });

  async function cargarDatos() {
    try {
      const res = await fetch("/api/hub", { cache: "no-store" });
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
    if (autenticado) {
      cargarDatos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autenticado]);

  const publicacionesFiltradas = useMemo(() => {
    if (selectedClienteId === "ALL") return publicaciones;
    return publicaciones.filter((p) => p.clienteId === selectedClienteId);
  }, [publicaciones, selectedClienteId]);

  function entrarConPin(e: React.FormEvent) {
    e.preventDefault();
    if (pin.trim() === "1234") {
      setErrorLogin("");
      setAutenticado(true);
    } else {
      setErrorLogin("Código incorrecto. Para la demo usa el código 1234.");
    }
  }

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

  if (!autenticado) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#111111] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5E2D9] p-8 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs font-semibold text-[#555] inline-flex items-center gap-1 hover:text-[#111]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver al inicio
            </Link>
            <span className="text-xl font-extrabold">
              Pulso<span className="text-[#9EE000]">.</span>
            </span>
          </div>

          <div className="space-y-1">
            <div className="w-10 h-10 rounded-full bg-[#F5F3EE] flex items-center justify-center mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-extrabold">Portal de Clientes</h1>
            <p className="text-sm text-[#555]">
              Área privada para revisar y aprobar tus piezas de contenido.
            </p>
          </div>

          <form onSubmit={entrarConPin} className="space-y-3">
            <input
              type="password"
              placeholder="Código de acceso (Demo: 1234)"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-4 py-2.5 text-sm"
            />
            {errorLogin && (
              <p className="text-xs text-rose-700 font-medium">{errorLogin}</p>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#2a2a2a] transition"
            >
              Ingresar al Portal
            </button>
          </form>

          <button
            type="button"
            onClick={() => setAutenticado(true)}
            className="w-full py-2.5 rounded-full bg-[#D7FF2F] text-[#111111] text-xs font-bold hover:brightness-95 transition"
          >
            Entrar en Modo Demostración (1 clic)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#111111]">
      {/* Aviso discreto de entorno de demostración */}
      <div className="bg-[#111111] text-white text-xs py-2 px-4 text-center">
        Entorno de Demostración con Datos Ficticios · Portal Privado de Clientes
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
            <h1 className="text-xl font-extrabold">Portal de Aprobaciones</h1>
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

            <button
              onClick={() => setShowNuevaPub(!showNuevaPub)}
              className="px-4 py-2 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#2a2a2a]"
            >
              <Plus className="w-4 h-4" />
              Nueva publicación
            </button>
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
          <p className="text-sm text-[#555]">Cargando publicaciones...</p>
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
                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${badge.style}`}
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
      </main>
    </div>
  );
}
