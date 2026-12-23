"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Edit3,
  FileText,
  Globe,
  Link2,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
  Upload,
  Users,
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
  estado: string;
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
};

type Documento = {
  id: string;
  clienteId: string | null;
  cliente: Cliente | null;
  titulo: string;
  tipo: string;
  archivoUrl: string;
  creadoEn: string;
};

type ConfigSitio = {
  marcaNombre: string;
  subtituloHero: string;
  notaPapel: string;
  metrica1Valor: string;
  metrica1Texto: string;
  metrica2Valor: string;
  metrica2Texto: string;
  metrica3Valor: string;
  metrica3Texto: string;
};

type AdminTab = "clientes" | "publicaciones" | "documentos" | "textos" | "leads";

/** Normaliza una fecha (ISO o YYYY-MM-DD) al formato YYYY-MM-DD del input date. */
function toDateInput(fecha: string): string {
  if (!fecha) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fecha;
  const d = new Date(fecha);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function AdminPanelPage() {
  const sesion = useSesion("/admin");
  const [bloqueo, setBloqueo] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>("clientes");
  const [loading, setLoading] = useState(true);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    null
  );

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [publicaciones, setPublicaciones] = useState<Publicacion[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [config, setConfig] = useState<ConfigSitio>({
    marcaNombre: "Pulso",
    subtituloHero: "",
    notaPapel: "",
    metrica1Valor: "50+",
    metrica1Texto: "Marcas apoyadas",
    metrica2Valor: "3M+",
    metrica2Texto: "Audiencia alcanzada",
    metrica3Valor: "98%",
    metrica3Texto: "Clientes satisfechos",
  });

  // Nuevo cliente
  const [nuevoCliente, setNuevoCliente] = useState({ nombre: "", rubro: "" });

  // Editar cliente
  const [editClienteId, setEditClienteId] = useState<string | null>(null);
  const [editClienteData, setEditClienteData] = useState({ nombre: "", rubro: "" });

  // Editar publicación
  const [editPubId, setEditPubId] = useState<string | null>(null);
  const [editPubData, setEditPubData] = useState({
    titulo: "",
    copy: "",
    fecha: "",
    canal: "Instagram",
    mediaUrl: "",
  });

  // Nueva publicación
  const [showNuevaPub, setShowNuevaPub] = useState(false);
  const [nuevaPub, setNuevaPub] = useState({
    clienteId: "",
    titulo: "",
    canal: "Instagram",
    formato: "Reel",
    mediaUrl: "",
    copy: "",
    fecha: "",
  });

  // Subir documento
  const [docForm, setDocForm] = useState({
    titulo: "",
    tipo: "Contrato",
    clienteId: "GENERAL",
    externalUrl: "",
  });
  const [docFile, setDocFile] = useState<File | null>(null);
  const [subiendoDoc, setSubiendoDoc] = useState(false);

  // Invitaciones (generar enlace de acceso para un cliente)
  const [invitando, setInvitando] = useState(false);

  async function cargarTodo() {
    try {
      const res = await fetch("/api/hub", { cache: "no-store" });
      if (res.status === 403) {
        const json = await res.json().catch(() => ({}));
        setBloqueo(json.error || "El acceso de tu cuenta está pausado.");
        return;
      }
      if (res.status === 401) {
        window.location.assign("/login?next=/admin");
        return;
      }
      const json = await res.json();
      setClientes(json.clientes ?? []);
      setPublicaciones(json.publicaciones ?? []);
      setLeads(json.leads ?? []);
      setDocumentos(json.documentos ?? []);
      if (json.config) setConfig(json.config);
      if (json.clientes?.length > 0) {
        setNuevaPub((prev) =>
          prev.clienteId ? prev : { ...prev, clienteId: json.clientes[0].id }
        );
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (sesion.fase === "ok") cargarTodo();
  }, [sesion.fase]);

  function notificar(tipo: "ok" | "error", texto: string) {
    setAviso({ tipo, texto });
  }

  /**
   * Maneja respuestas de auth en acciones de escritura:
   * - 401: la sesión expiró o fue revocada -> volver al login.
   * - 403: agencia pausada/vencida o sin permiso -> pantalla de bloqueo.
   * Devuelve true si la respuesta requirió intervención (la acción debe cortar).
   */
  function manejarAuth(res: Response): boolean {
    if (res.status === 401) {
      window.location.assign("/login?next=/admin");
      return true;
    }
    if (res.status === 403) {
      setBloqueo(
        "Tu sesión no tiene permiso o el acceso de la agencia está pausado."
      );
      return true;
    }
    return false;
  }

  // --- CLIENTES (CREAR, PAUSAR POR PAGO, ELIMINAR) ---
  async function crearCliente(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevoCliente),
    });
    if (!res.ok) return notificar("error", "No se pudo crear el cliente.");
    setNuevoCliente({ nombre: "", rubro: "" });
    notificar("ok", "Cliente creado correctamente.");
    await cargarTodo();
  }

  async function toggleActivoCliente(c: Cliente) {
    const res = await fetch(`/api/clients/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activo: !c.activo }),
    });
    if (!res.ok) return notificar("error", "Error cambiando estado del cliente.");
    notificar(
      "ok",
      c.activo
        ? `Cliente "${c.nombre}" pausado (acceso bloqueado hasta regularizar pago).`
        : `Cliente "${c.nombre}" reactivado.`
    );
    await cargarTodo();
  }

  async function eliminarCliente(c: Cliente) {
    if (!confirm(`¿Eliminar a "${c.nombre}" y todas sus publicaciones/documentos?`))
      return;
    const res = await fetch(`/api/clients/${c.id}`, { method: "DELETE" });
    if (manejarAuth(res)) return;
    if (!res.ok) return notificar("error", "No se pudo eliminar el cliente.");
    notificar("ok", `Cliente "${c.nombre}" eliminado.`);
    await cargarTodo();
  }

  function iniciarEdicionCliente(c: Cliente) {
    setEditClienteId(c.id);
    setEditClienteData({ nombre: c.nombre, rubro: c.rubro });
  }

  async function guardarEdicionCliente(id: string) {
    const nombre = editClienteData.nombre.trim();
    const rubro = editClienteData.rubro.trim();
    if (!nombre || !rubro) {
      return notificar("error", "Nombre y rubro son obligatorios.");
    }
    const res = await fetch(`/api/clients/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, rubro }),
    });
    if (manejarAuth(res)) return;
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      return notificar("error", json.error || "No se pudo editar el cliente.");
    }
    setEditClienteId(null);
    notificar("ok", "Cliente actualizado.");
    await cargarTodo();
  }

  // --- PUBLICACIONES (EDITAR TEXTO, BORRAR) ---
  function iniciarEdicionPub(p: Publicacion) {
    setEditPubId(p.id);
    setEditPubData({
      titulo: p.titulo,
      copy: p.copy,
      // El <input type="date"> requiere YYYY-MM-DD; la fecha llega como ISO.
      fecha: toDateInput(p.fecha),
      canal: p.canal,
      mediaUrl: p.mediaUrl,
    });
  }

  async function guardarEdicionPub(id: string) {
    const res = await fetch(`/api/pieces/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editPubData),
    });
    if (!res.ok) return notificar("error", "No se pudo guardar la publicación.");
    setEditPubId(null);
    notificar("ok", "Publicación actualizada.");
    await cargarTodo();
  }

  async function eliminarPub(id: string, titulo: string) {
    if (!confirm(`¿Eliminar la publicación "${titulo}"?`)) return;
    const res = await fetch(`/api/pieces/${id}`, { method: "DELETE" });
    if (manejarAuth(res)) return;
    if (!res.ok) return notificar("error", "No se pudo eliminar.");
    notificar("ok", "Publicación eliminada.");
    await cargarTodo();
  }

  async function crearPublicacion(e: React.FormEvent) {
    e.preventDefault();
    if (!nuevaPub.clienteId) {
      return notificar("error", "Selecciona un cliente.");
    }
    const res = await fetch("/api/pieces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevaPub),
    });
    if (manejarAuth(res)) return;
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return notificar("error", json.error || "No se pudo crear la publicación.");
    }
    setShowNuevaPub(false);
    setNuevaPub((prev) => ({ ...prev, titulo: "", copy: "", mediaUrl: "" }));
    notificar("ok", "Publicación creada (estado: Por revisar).");
    await cargarTodo();
  }

  // --- INVITACIONES ---
  async function generarInvitacionCliente(c: Cliente) {
    const email = prompt(
      `Correo de la persona que accederá al portal como cliente "${c.nombre}":`
    );
    if (!email) return;
    setInvitando(true);
    try {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role: "CLIENT", clienteId: c.id }),
      });
      if (manejarAuth(res)) return;
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return notificar("error", json.error || "No se pudo generar el enlace.");
      }
      await navigator.clipboard.writeText(json.url).catch(() => {});
      notificar(
        "ok",
        "Enlace de acceso copiado al portapapeles (válido 48 h): " + json.url
      );
    } finally {
      setInvitando(false);
    }
  }

  // --- DOCUMENTOS (SUBIR ARCHIVO REAL O LINK, ELIMINAR) ---
  async function subirDocumento(e: React.FormEvent) {
    e.preventDefault();
    setSubiendoDoc(true);
    try {
      const fd = new FormData();
      fd.append("titulo", docForm.titulo);
      fd.append("tipo", docForm.tipo);
      fd.append("clienteId", docForm.clienteId);
      fd.append("externalUrl", docForm.externalUrl);
      if (docFile) fd.append("file", docFile);

      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) return notificar("error", json.error || "Error subiendo archivo.");

      setDocForm({ titulo: "", tipo: "Contrato", clienteId: "GENERAL", externalUrl: "" });
      setDocFile(null);
      notificar("ok", "Documento subido y guardado.");
      await cargarTodo();
    } finally {
      setSubiendoDoc(false);
    }
  }

  async function eliminarDocumento(id: string) {
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (!res.ok) return notificar("error", "No se pudo eliminar el documento.");
    notificar("ok", "Documento eliminado.");
    await cargarTodo();
  }

  // --- TEXTOS DE LA WEB (CMS) ---
  async function guardarTextosWeb(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/site", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    if (manejarAuth(res)) return;
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      return notificar("error", json.error || "No se pudieron guardar los textos.");
    }
    notificar("ok", "¡Textos de la página web actualizados en vivo!");
  }

  // --- LEADS (CAMBIAR ESTADO, ELIMINAR) ---
  async function cambiarEstadoLead(id: string, estado: string) {
    // Actualización optimista del estado local para feedback inmediato.
    const previos = leads;
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, estado } : l)));

    const res = await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
    });
    if (manejarAuth(res)) return;
    if (!res.ok) {
      setLeads(previos); // revertir si falló
      const json = await res.json().catch(() => ({}));
      return notificar("error", json.error || "No se pudo cambiar el estado.");
    }
    notificar("ok", "Estado del prospecto actualizado.");
  }

  async function eliminarLead(id: string) {
    const lead = leads.find((l) => l.id === id);
    if (!confirm(`¿Eliminar el prospecto "${lead?.nombre ?? id}"?`)) return;

    const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
    if (manejarAuth(res)) return;
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      return notificar("error", json.error || "No se pudo eliminar el prospecto.");
    }
    // Actualiza el estado local inmediatamente tras el 200.
    setLeads((prev) => prev.filter((l) => l.id !== id));
    notificar("ok", "Prospecto eliminado.");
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
        Panel Privado de Agencia · Control Total (Clientes, Pagos, Textos, Documentos y
        Leads)
      </div>

      <header className="bg-[#F5F3EE]/90 backdrop-blur border-b border-neutral-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-neutral-200 inline-flex items-center gap-1 hover:bg-[#EAE6DC]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Ver Web Pública
            </Link>
            <MarcaPortal agency={agencia} fallback="Panel de Agencia" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <nav className="flex flex-wrap gap-1.5 bg-white p-1 rounded-full border border-neutral-200">
              {[
                { id: "clientes", label: `Clientes (${clientes.length})` },
                { id: "publicaciones", label: `Publicaciones (${publicaciones.length})` },
                { id: "documentos", label: `Documentos (${documentos.length})` },
                { id: "textos", label: "Editar Web" },
                { id: "leads", label: `Leads (${leads.length})` },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as AdminTab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    tab === item.id
                      ? "bg-[var(--brand-primary)] text-[var(--brand-secondary)]"
                      : "text-[#444] hover:bg-[#F5F3EE]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <BarraSesion user={usuario} />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-6">
        {aviso && (
          <div
            className={`px-4 py-3 rounded-lg border text-sm font-medium flex items-center justify-between ${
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

        {loading ? (
          <p className="text-sm text-[#555]">Cargando panel...</p>
        ) : (
          <>
            {/* 1. CLIENTES Y CONTROL DE PAGOS */}
            {tab === "clientes" && (
              <div className="space-y-6">
                <form
                  onSubmit={crearCliente}
                  className="p-5 rounded-xl bg-white border border-neutral-200 grid sm:grid-cols-3 gap-3 items-center"
                >
                  <input
                    type="text"
                    placeholder="Nombre del cliente o marca"
                    value={nuevoCliente.nombre}
                    onChange={(e) =>
                      setNuevoCliente({ ...nuevoCliente, nombre: e.target.value })
                    }
                    className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Rubro (ej. Gastronomía, Salud)"
                    value={nuevoCliente.rubro}
                    onChange={(e) =>
                      setNuevoCliente({ ...nuevoCliente, rubro: e.target.value })
                    }
                    className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                    required
                  />
                  <button
                    type="submit"
                    className="py-2.5 px-4 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[#D7FF2F]" />
                    Agregar cliente
                  </button>
                </form>

                <div className="grid gap-3">
                  {clientes.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-xl bg-white border border-neutral-200"
                    >
                      {editClienteId === c.id ? (
                        <div className="space-y-3">
                          <div className="grid sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={editClienteData.nombre}
                              onChange={(e) =>
                                setEditClienteData({
                                  ...editClienteData,
                                  nombre: e.target.value,
                                })
                              }
                              placeholder="Nombre del cliente o marca"
                              className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                            />
                            <input
                              type="text"
                              value={editClienteData.rubro}
                              onChange={(e) =>
                                setEditClienteData({
                                  ...editClienteData,
                                  rubro: e.target.value,
                                })
                              }
                              placeholder="Rubro"
                              className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setEditClienteId(null)}
                              className="px-4 py-2 rounded-full bg-[#EFECE4] text-xs font-semibold"
                            >
                              Cancelar
                            </button>
                            <button
                              onClick={() => guardarEdicionCliente(c.id)}
                              className="px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5 text-[#D7FF2F]" />
                              Guardar cambios
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-base">{c.nombre}</h3>
                              <span
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                  c.activo
                                    ? "bg-[#D7FF2F] text-[#111]"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {c.activo ? "Activo (al día)" : "Pausado por pago"}
                              </span>
                            </div>
                            <p className="text-xs text-[#555]">{c.rubro}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => iniciarEdicionCliente(c)}
                              className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-neutral-50"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Editar
                            </button>
                            <button
                              onClick={() => generarInvitacionCliente(c)}
                              disabled={invitando}
                              className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-neutral-50 disabled:opacity-50"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              Generar enlace de acceso
                            </button>
                            <button
                              onClick={() => toggleActivoCliente(c)}
                              className="px-3.5 py-2 rounded-full border border-[#D8D4C8] bg-[#F5F3EE] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#EAE6DC]"
                            >
                              {c.activo ? (
                                <>
                                  <PauseCircle className="w-4 h-4 text-rose-700" />
                                  Pausar por impago
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-4 h-4 text-emerald-700" />
                                  Reactivar cliente
                                </>
                              )}
                            </button>

                            <button
                              onClick={() => eliminarCliente(c)}
                              className="px-3.5 py-2 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center gap-1 hover:bg-rose-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Eliminar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. PUBLICACIONES (CREAR / EDITAR TEXTO / BORRAR) */}
            {tab === "publicaciones" && (
              <div className="grid gap-4">
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowNuevaPub((v) => !v)}
                    className="px-3.5 py-2 rounded-lg bg-[var(--brand-primary)] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
                  >
                    <Plus className="w-4 h-4 text-[var(--brand-secondary)]" />
                    Nueva publicación
                  </button>
                </div>

                {showNuevaPub && (
                  <form
                    onSubmit={crearPublicacion}
                    className="p-4 rounded-xl bg-white border border-neutral-200 space-y-3"
                  >
                    <h3 className="font-bold text-sm">Nueva publicación</h3>
                    <div className="grid sm:grid-cols-4 gap-3">
                      <select
                        value={nuevaPub.clienteId}
                        onChange={(e) =>
                          setNuevaPub({ ...nuevaPub, clienteId: e.target.value })
                        }
                        className="bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-sm"
                        required
                      >
                        <option value="" disabled>
                          Cliente…
                        </option>
                        {clientes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Título"
                        value={nuevaPub.titulo}
                        onChange={(e) =>
                          setNuevaPub({ ...nuevaPub, titulo: e.target.value })
                        }
                        className="bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-sm"
                        required
                      />
                      <select
                        value={nuevaPub.canal}
                        onChange={(e) =>
                          setNuevaPub({ ...nuevaPub, canal: e.target.value })
                        }
                        className="bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-sm"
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
                        className="bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-sm"
                        required
                      />
                    </div>
                    <textarea
                      rows={3}
                      placeholder="Copy de la publicación…"
                      value={nuevaPub.copy}
                      onChange={(e) =>
                        setNuevaPub({ ...nuevaPub, copy: e.target.value })
                      }
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-neutral-500">
                        Se crea en estado “Por revisar”.
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setShowNuevaPub(false)}
                          className="px-4 py-2 rounded-lg bg-neutral-100 text-xs font-semibold"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-neutral-900 text-white text-xs font-semibold"
                        >
                          Crear publicación
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {publicaciones.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl bg-white border border-neutral-200 space-y-3"
                  >
                    {editPubId === p.id ? (
                      <div className="space-y-3">
                        <div className="grid sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={editPubData.titulo}
                            onChange={(e) =>
                              setEditPubData({ ...editPubData, titulo: e.target.value })
                            }
                            className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                          />
                          <input
                            type="text"
                            value={editPubData.canal}
                            onChange={(e) =>
                              setEditPubData({ ...editPubData, canal: e.target.value })
                            }
                            className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                          />
                          <input
                            type="date"
                            value={editPubData.fecha}
                            onChange={(e) =>
                              setEditPubData({ ...editPubData, fecha: e.target.value })
                            }
                            className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                          />
                        </div>
                        <input
                          type="url"
                          placeholder="URL imagen/video"
                          value={editPubData.mediaUrl}
                          onChange={(e) =>
                            setEditPubData({ ...editPubData, mediaUrl: e.target.value })
                          }
                          className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                        />
                        <textarea
                          rows={3}
                          value={editPubData.copy}
                          onChange={(e) =>
                            setEditPubData({ ...editPubData, copy: e.target.value })
                          }
                          className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditPubId(null)}
                            className="px-4 py-2 rounded-full bg-[#EFECE4] text-xs font-semibold"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => guardarEdicionPub(p.id)}
                            className="px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5 text-[#D7FF2F]" />
                            Guardar cambios
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1 max-w-2xl">
                          <p className="text-xs font-bold text-[#666]">
                            {p.cliente.nombre} · {p.canal} · {p.fecha} · Estado:{" "}
                            {p.estado}
                          </p>
                          <h3 className="font-bold text-base">{p.titulo}</h3>
                          <p className="text-sm text-[#333]">{p.copy}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => iniciarEdicionPub(p)}
                            className="px-3.5 py-2 rounded-full bg-[#F5F3EE] border border-[#D8D4C8] text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar texto
                          </button>
                          <button
                            onClick={() => eliminarPub(p.id, p.titulo)}
                            className="px-3.5 py-2 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Borrar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* 3. SUBIR Y GESTIONAR DOCUMENTOS */}
            {tab === "documentos" && (
              <div className="space-y-6">
                <form
                  onSubmit={subirDocumento}
                  className="p-5 rounded-xl bg-white border border-neutral-200 space-y-4"
                >
                  <h2 className="font-bold text-lg flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Subir documento (contrato, propuesta, reporte o brief)
                  </h2>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Título del documento"
                      value={docForm.titulo}
                      onChange={(e) =>
                        setDocForm({ ...docForm, titulo: e.target.value })
                      }
                      className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                      required
                    />
                    <select
                      value={docForm.tipo}
                      onChange={(e) =>
                        setDocForm({ ...docForm, tipo: e.target.value })
                      }
                      className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                    >
                      <option>Contrato</option>
                      <option>Propuesta</option>
                      <option>Reporte</option>
                      <option>Brief</option>
                    </select>
                    <select
                      value={docForm.clienteId}
                      onChange={(e) =>
                        setDocForm({ ...docForm, clienteId: e.target.value })
                      }
                      className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                    >
                      <option value="GENERAL">Documento interno (Agencia)</option>
                      {clientes.map((c) => (
                        <option key={c.id} value={c.id}>
                          Cliente: {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 items-center">
                    <input
                      type="file"
                      onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                      className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-xs"
                    />
                    <input
                      type="url"
                      placeholder="O pega un enlace externo (Drive, PDF, etc.)"
                      value={docForm.externalUrl}
                      onChange={(e) =>
                        setDocForm({ ...docForm, externalUrl: e.target.value })
                      }
                      className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={subiendoDoc}
                    className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4 text-[#D7FF2F]" />
                    {subiendoDoc ? "Subiendo..." : "Guardar documento"}
                  </button>
                </form>

                <div className="grid gap-3">
                  {documentos.length === 0 ? (
                    <p className="text-sm text-[#555]">
                      Aún no has subido documentos.
                    </p>
                  ) : (
                    documentos.map((d) => (
                      <div
                        key={d.id}
                        className="p-4 rounded-lg bg-white border border-neutral-200 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#F5F3EE] flex items-center justify-center">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-bold text-sm">{d.titulo}</p>
                            <p className="text-xs text-[#555]">
                              {d.tipo} ·{" "}
                              {d.cliente ? d.cliente.nombre : "Agencia (General)"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <a
                            href={d.archivoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3.5 py-1.5 rounded-full bg-[#111111] text-white text-xs font-semibold"
                          >
                            Abrir / Descargar
                          </a>
                          <button
                            onClick={() => eliminarDocumento(d.id)}
                            className="px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 4. EDITAR TEXTOS DE LA PÁGINA WEB */}
            {tab === "textos" && (
              <form
                onSubmit={guardarTextosWeb}
                className="p-4 rounded-xl bg-white border border-neutral-200 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5" />
                  <h2 className="text-lg font-bold">
                    Editar textos de la página pública (sin tocar código)
                  </h2>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#555]">
                      Nombre de la marca
                    </label>
                    <input
                      type="text"
                      value={config.marcaNombre}
                      onChange={(e) =>
                        setConfig({ ...config, marcaNombre: e.target.value })
                      }
                      className="w-full mt-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#555]">
                      Nota adhesiva del Hero
                    </label>
                    <input
                      type="text"
                      value={config.notaPapel}
                      onChange={(e) =>
                        setConfig({ ...config, notaPapel: e.target.value })
                      }
                      className="w-full mt-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#555]">
                    Descripción principal del Hero
                  </label>
                  <textarea
                    rows={3}
                    value={config.subtituloHero}
                    onChange={(e) =>
                      setConfig({ ...config, subtituloHero: e.target.value })
                    }
                    className="w-full mt-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#555]">
                      Métrica 1 (Valor / Texto)
                    </label>
                    <input
                      type="text"
                      value={config.metrica1Valor}
                      onChange={(e) =>
                        setConfig({ ...config, metrica1Valor: e.target.value })
                      }
                      className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={config.metrica1Texto}
                      onChange={(e) =>
                        setConfig({ ...config, metrica1Texto: e.target.value })
                      }
                      className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#555]">
                      Métrica 2 (Valor / Texto)
                    </label>
                    <input
                      type="text"
                      value={config.metrica2Valor}
                      onChange={(e) =>
                        setConfig({ ...config, metrica2Valor: e.target.value })
                      }
                      className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={config.metrica2Texto}
                      onChange={(e) =>
                        setConfig({ ...config, metrica2Texto: e.target.value })
                      }
                      className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#555]">
                      Métrica 3 (Valor / Texto)
                    </label>
                    <input
                      type="text"
                      value={config.metrica3Valor}
                      onChange={(e) =>
                        setConfig({ ...config, metrica3Valor: e.target.value })
                      }
                      className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={config.metrica3Texto}
                      onChange={(e) =>
                        setConfig({ ...config, metrica3Texto: e.target.value })
                      }
                      className="w-full bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Check className="w-4 h-4 text-[#D7FF2F]" />
                  Guardar textos en la web
                </button>
              </form>
            )}

            {/* 5. PROSPECTOS / LEADS */}
            {tab === "leads" && (
              <div className="grid gap-3">
                {leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-4 rounded-xl bg-white border border-neutral-200 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="font-bold text-base flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        {lead.nombre}{" "}
                        <span className="text-[#555] font-normal">— {lead.empresa}</span>
                      </p>
                      <p className="text-xs text-[#555]">
                        {lead.email} · {lead.servicio}
                      </p>
                      {lead.mensaje && (
                        <p className="text-sm text-[#222] pt-1">{lead.mensaje}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={lead.estado}
                        onChange={(e) => cambiarEstadoLead(lead.id, e.target.value)}
                        className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-full px-3 py-1.5 text-xs font-semibold"
                      >
                        <option value="NUEVO">NUEVO</option>
                        <option value="CONTACTADO">CONTACTADO</option>
                        <option value="CERRADO">CERRADO</option>
                      </select>
                      <button
                        onClick={() => eliminarLead(lead.id)}
                        className="px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
