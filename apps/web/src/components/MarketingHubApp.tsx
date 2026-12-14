"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  MessageSquare,
  Plus,
  Send,
  Smartphone,
  Sparkles,
  Users,
  AlertTriangle,
} from "lucide-react";

type CommentItem = {
  id: string;
  body: string;
  createdAt: string;
  author: { name: string; role: string };
};

type ContentPiece = {
  id: string;
  campaignId: string;
  title: string;
  channel: string;
  format: string;
  copyText: string;
  scheduledDate: string;
  status: string;
  revisionRound: number;
  version: number;
  comments: CommentItem[];
};

type Client = {
  id: string;
  name: string;
  industry: string;
  brandTone: string;
  channels: string;
};

type Campaign = {
  id: string;
  clientId: string;
  title: string;
  objective: string;
  month: string;
  reach: number;
  clicks: number;
  leadsGen: number;
  client: Client;
  pieces: ContentPiece[];
};

type Lead = {
  id: string;
  name: string;
  email: string;
  company: string;
  service: string;
  budget: string;
  message: string;
  status: string;
  createdAt: string;
};

type Agency = {
  id: string;
  name: string;
  plan: string;
};

type HubData = {
  agency: Agency;
  clients: Client[];
  campaigns: Campaign[];
  leads: Lead[];
};

type TabKey = "portal" | "landing" | "leads" | "reportes";

const STATUS_BADGES: Record<string, { label: string; classes: string }> = {
  BORRADOR: {
    label: "Borrador",
    classes: "bg-slate-800 text-slate-300 border-slate-700",
  },
  EN_REVISION: {
    label: "En revisión",
    classes: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  CAMBIOS_SOLICITADOS: {
    label: "Cambios solicitados",
    classes: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  APROBADO: {
    label: "Aprobado",
    classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  PUBLICADO: {
    label: "Publicado",
    classes: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  },
};

export default function MarketingHubApp() {
  const [data, setData] = useState<HubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("portal");
  const [selectedClientId, setSelectedClientId] = useState<string>("ALL");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // Formulario nueva pieza
  const [showNewPiece, setShowNewPiece] = useState(false);
  const [newPiece, setNewPiece] = useState({
    campaignId: "",
    title: "",
    channel: "Instagram",
    format: "Reel",
    copyText: "",
    scheduledDate: "2026-12-20",
  });

  // Formulario de Lead (Landing pública)
  const [leadForm, setLeadForm] = useState({
    name: "",
    email: "",
    company: "",
    service: "Gestión de Redes + Meta Ads",
    budget: "$500 - $1.000 USD/mes",
    message: "",
  });
  const [submittingLead, setSubmittingLead] = useState(false);

  async function loadHub() {
    try {
      const res = await fetch("/api/hub", { cache: "no-store" });
      const json = await res.json();
      setData(json);
      if (json.campaigns?.length > 0 && !newPiece.campaignId) {
        setNewPiece((prev) => ({ ...prev, campaignId: json.campaigns[0].id }));
      }
    } catch {
      setFeedbackMsg({
        type: "error",
        text: "Error de conexión al cargar la plataforma.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCampaigns = useMemo(() => {
    if (!data) return [];
    if (selectedClientId === "ALL") return data.campaigns;
    return data.campaigns.filter((c) => c.clientId === selectedClientId);
  }, [data, selectedClientId]);

  const totals = useMemo(() => {
    if (!data) return { reach: 0, clicks: 0, leadsGen: 0, pendingReview: 0, approved: 0 };
    let reach = 0;
    let clicks = 0;
    let leadsGen = 0;
    let pendingReview = 0;
    let approved = 0;

    for (const c of data.campaigns) {
      reach += c.reach;
      clicks += c.clicks;
      leadsGen += c.leadsGen;
      for (const p of c.pieces) {
        if (p.status === "EN_REVISION" || p.status === "CAMBIOS_SOLICITADOS") {
          pendingReview++;
        }
        if (p.status === "APROBADO" || p.status === "PUBLICADO") {
          approved++;
        }
      }
    }
    return { reach, clicks, leadsGen, pendingReview, approved };
  }, [data]);

  async function handleReview(pieceId: string, action: "APPROVE" | "REQUEST_CHANGES") {
    setFeedbackMsg(null);
    const comment = commentDrafts[pieceId] ?? "";

    const res = await fetch(`/api/pieces/${pieceId}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, comment }),
    });
    const result = await res.json();

    if (!res.ok) {
      setFeedbackMsg({ type: "error", text: result.error || "Error al revisar pieza." });
      return;
    }

    setCommentDrafts((prev) => ({ ...prev, [pieceId]: "" }));
    setFeedbackMsg({
      type: "ok",
      text:
        action === "APPROVE"
          ? "Pieza aprobada correctamente (RN-05: versión bloqueada)."
          : "Cambios solicitados y registrados en el historial.",
    });
    await loadHub();
  }

  async function handleCreatePiece(e: React.FormEvent) {
    e.preventDefault();
    setFeedbackMsg(null);
    const res = await fetch("/api/pieces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPiece),
    });
    const result = await res.json();
    if (!res.ok) {
      setFeedbackMsg({ type: "error", text: result.error || "Error al crear pieza." });
      return;
    }
    setShowNewPiece(false);
    setNewPiece((prev) => ({ ...prev, title: "", copyText: "" }));
    setFeedbackMsg({ type: "ok", text: "Nueva pieza enviada a revisión." });
    await loadHub();
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingLead(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(leadForm),
      });
      const result = await res.json();
      if (!res.ok) {
        setFeedbackMsg({ type: "error", text: result.error || "Revisa los campos." });
        return;
      }
      setLeadForm({
        name: "",
        email: "",
        company: "",
        service: "Gestión de Redes + Meta Ads",
        budget: "$500 - $1.000 USD/mes",
        message: "",
      });
      setFeedbackMsg({
        type: "ok",
        text: "¡Solicitud enviada! El lead ya aparece en el CRM (RN-11).",
      });
      await loadHub();
    } finally {
      setSubmittingLead(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">
        Cargando MarketingHub AI...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Barra superior */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow">
              M
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-semibold text-base tracking-tight">
                  {data?.agency.name ?? "MarketingHub AI"}
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Plan {data?.agency.plan ?? "PRO"}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Web + App PWA para gestión de campañas y aprobaciones
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab("portal")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                activeTab === "portal"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Portal Clientes
            </button>
            <button
              onClick={() => setActiveTab("landing")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                activeTab === "landing"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Web Pública & Cotizador
            </button>
            <button
              onClick={() => setActiveTab("leads")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                activeTab === "leads"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              CRM Leads ({data?.leads.length ?? 0})
            </button>
            <button
              onClick={() => setActiveTab("reportes")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                activeTab === "reportes"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Métricas & Reporte IA
            </button>
          </nav>
        </div>
      </header>

      {/* Notificación de estado */}
      {feedbackMsg && (
        <div className="max-w-6xl w-full mx-auto px-4 pt-4">
          <div
            className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between ${
              feedbackMsg.type === "ok"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                : "bg-rose-500/10 border-rose-500/30 text-rose-200"
            }`}
          >
            <span>{feedbackMsg.text}</span>
            <button
              onClick={() => setFeedbackMsg(null)}
              className="text-xs opacity-75 hover:opacity-100 ml-4"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      <main className="max-w-6xl w-full mx-auto px-4 py-6 flex-1 space-y-6">
        {/* Resumen rápido */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400">Clientes activos</p>
            <p className="text-2xl font-bold mt-1">{data?.clients.length ?? 0}</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400">Piezas por revisar</p>
            <p className="text-2xl font-bold mt-1 text-amber-300">
              {totals.pendingReview}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400">Piezas aprobadas</p>
            <p className="text-2xl font-bold mt-1 text-emerald-300">
              {totals.approved}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400">Leads captados (Web)</p>
            <p className="text-2xl font-bold mt-1 text-indigo-300">
              {data?.leads.length ?? 0}
            </p>
          </div>
        </section>

        {/* PESTAÑA 1: PORTAL DE CLIENTES Y APROBACIONES */}
        {activeTab === "portal" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs text-slate-400">Filtrar por cliente:</label>
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm"
                >
                  <option value="ALL">Todos los clientes</option>
                  {data?.clients.map((cl) => (
                    <option key={cl.id} value={cl.id}>
                      {cl.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => setShowNewPiece(!showNewPiece)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Nueva pieza de contenido
              </button>
            </div>

            {showNewPiece && (
              <form
                onSubmit={handleCreatePiece}
                className="p-5 rounded-2xl bg-slate-900 border border-indigo-500/40 space-y-4"
              >
                <h3 className="font-semibold text-sm">
                  Crear nueva pieza para aprobación del cliente
                </h3>
                <div className="grid md:grid-cols-4 gap-3">
                  <select
                    value={newPiece.campaignId}
                    onChange={(e) =>
                      setNewPiece({ ...newPiece, campaignId: e.target.value })
                    }
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    required
                  >
                    {data?.campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.client.name} — {c.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Título (ej. Reel Descuento)"
                    value={newPiece.title}
                    onChange={(e) =>
                      setNewPiece({ ...newPiece, title: e.target.value })
                    }
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    required
                  />
                  <select
                    value={newPiece.channel}
                    onChange={(e) =>
                      setNewPiece({ ...newPiece, channel: e.target.value })
                    }
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                  >
                    <option>Instagram</option>
                    <option>TikTok</option>
                    <option>Meta Ads</option>
                    <option>LinkedIn</option>
                  </select>
                  <input
                    type="date"
                    value={newPiece.scheduledDate}
                    onChange={(e) =>
                      setNewPiece({ ...newPiece, scheduledDate: e.target.value })
                    }
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    required
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Escribe aquí el copy o guion de la publicación..."
                  value={newPiece.copyText}
                  onChange={(e) =>
                    setNewPiece({ ...newPiece, copyText: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                  required
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewPiece(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium"
                  >
                    Enviar a revisión
                  </button>
                </div>
              </form>
            )}

            {filteredCampaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-xs font-medium text-indigo-400">
                      {campaign.client.name} · {campaign.month}
                    </span>
                    <h2 className="text-lg font-semibold">{campaign.title}</h2>
                    <p className="text-xs text-slate-400">
                      Objetivo: {campaign.objective} · Tono IA: {campaign.client.brandTone}
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {campaign.pieces.map((piece) => {
                    const badge =
                      STATUS_BADGES[piece.status] ?? STATUS_BADGES.BORRADOR;
                    return (
                      <div
                        key={piece.id}
                        className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-medium text-sm">{piece.title}</h3>
                              <p className="text-xs text-slate-400">
                                {piece.channel} · {piece.format} · Fecha:{" "}
                                {piece.scheduledDate}
                              </p>
                            </div>
                            <span
                              className={`text-[11px] px-2.5 py-0.5 rounded-full border ${badge.classes}`}
                            >
                              {badge.label}
                            </span>
                          </div>

                          <p className="text-sm text-slate-200 bg-slate-900 p-3 rounded-lg border border-slate-800/80">
                            {piece.copyText}
                          </p>

                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>
                              Versión v{piece.version} · Ronda de revisión #
                              {piece.revisionRound}
                            </span>
                            {piece.revisionRound > 2 && (
                              <span className="text-amber-300 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                Superó 2 rondas (RN-07)
                              </span>
                            )}
                          </div>

                          {piece.comments.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {piece.comments.map((cm) => (
                                <div
                                  key={cm.id}
                                  className="text-xs bg-slate-900/70 px-2.5 py-2 rounded-lg border border-slate-800"
                                >
                                  <span className="font-medium text-indigo-300">
                                    {cm.author.name}:{" "}
                                  </span>
                                  <span className="text-slate-300">{cm.body}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {piece.status !== "APROBADO" ? (
                          <div className="space-y-2 pt-2 border-t border-slate-800">
                            <input
                              type="text"
                              placeholder="Escribe feedback (obligatorio si pides cambios - RN-06)"
                              value={commentDrafts[piece.id] ?? ""}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({
                                  ...prev,
                                  [piece.id]: e.target.value,
                                }))
                              }
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleReview(piece.id, "APPROVE")}
                                className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium flex items-center justify-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Aprobar pieza
                              </button>
                              <button
                                onClick={() =>
                                  handleReview(piece.id, "REQUEST_CHANGES")
                                }
                                className="flex-1 py-1.5 px-3 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-200 border border-rose-500/30 text-xs font-medium flex items-center justify-center gap-1.5"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                Pedir cambios
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-emerald-300 flex items-center gap-1.5 pt-2 border-t border-slate-800">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Aprobado y bloqueado para publicación (RN-05)
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* PESTAÑA 2: WEB PÚBLICA Y COTIZADOR */}
        {activeTab === "landing" && (
          <section className="grid md:grid-cols-2 gap-6 items-start">
            <div className="space-y-5 p-6 rounded-2xl bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-500/30">
              <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                <Smartphone className="w-3.5 h-3.5" />
                Web + App Instalable (PWA)
              </span>
              <h2 className="text-3xl font-bold leading-tight">
                Hacemos crecer tu marca sin caos de aprobaciones por WhatsApp.
              </h2>
              <p className="text-sm text-slate-300">
                Gestionamos tus redes sociales, pauta digital y contenido mensual con
                un portal privado donde apruebas tus publicaciones en un clic y ves
                tus resultados en tiempo real.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <p className="font-semibold text-sm">Plan Impulso</p>
                  <p className="text-indigo-300 font-bold text-lg">$350 USD/mes</p>
                  <p className="text-xs text-slate-400 mt-1">
                    12 piezas/mes, calendario editorial y portal de aprobación.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-indigo-500/40">
                  <p className="font-semibold text-sm">Plan Escala + Ads</p>
                  <p className="text-indigo-300 font-bold text-lg">$690 USD/mes</p>
                  <p className="text-xs text-slate-400 mt-1">
                    24 piezas, Meta/Google Ads, App PWA y reporte ejecutivo IA.
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleLeadSubmit}
              className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
            >
              <div>
                <h3 className="text-lg font-semibold">Cotiza tu plan de marketing</h3>
                <p className="text-xs text-slate-400">
                  Al enviar, este formulario crea un Lead real en la base de datos
                  (Regla RN-11).
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Tu nombre completo"
                  value={leadForm.name}
                  onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                  required
                />
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  value={leadForm.email}
                  onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                  required
                />
              </div>

              <input
                type="text"
                placeholder="Nombre de tu empresa o emprendimiento"
                value={leadForm.company}
                onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                required
              />

              <div className="grid sm:grid-cols-2 gap-3">
                <select
                  value={leadForm.service}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, service: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                >
                  <option>Gestión de Redes + Meta Ads</option>
                  <option>Solo Contenido & Reels</option>
                  <option>Campañas de Leads + Portal</option>
                </select>
                <select
                  value={leadForm.budget}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, budget: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                >
                  <option>$300 - $500 USD/mes</option>
                  <option>$500 - $1.000 USD/mes</option>
                  <option>$1.000+ USD/mes</option>
                </select>
              </div>

              <textarea
                rows={3}
                placeholder="Cuéntanos brevemente tu objetivo..."
                value={leadForm.message}
                onChange={(e) => setLeadForm({ ...leadForm, message: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
              />

              <button
                type="submit"
                disabled={submittingLead}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-medium text-sm flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {submittingLead ? "Enviando..." : "Solicitar propuesta"}
              </button>
            </form>
          </section>
        )}

        {/* PESTAÑA 3: CRM DE LEADS */}
        {activeTab === "leads" && (
          <section className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Prospectos captados (CRM)</h2>
                <p className="text-xs text-slate-400">
                  Registro automático desde la web pública y cotizador (RN-11).
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-4">Contacto</th>
                    <th className="py-2 pr-4">Empresa</th>
                    <th className="py-2 pr-4">Servicio</th>
                    <th className="py-2 pr-4">Presupuesto</th>
                    <th className="py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data?.leads.map((lead) => (
                    <tr key={lead.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium">{lead.name}</p>
                        <p className="text-xs text-slate-400">{lead.email}</p>
                      </td>
                      <td className="py-3 pr-4">{lead.company}</td>
                      <td className="py-3 pr-4 text-slate-300">{lead.service}</td>
                      <td className="py-3 pr-4 text-slate-300">{lead.budget}</td>
                      <td className="py-3">
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                          {lead.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* PESTAÑA 4: MÉTRICAS Y REPORTE EJECUTIVO IA */}
        {activeTab === "reportes" && (
          <section className="space-y-5">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <p className="text-xs text-slate-400">Alcance total campañas</p>
                <p className="text-3xl font-bold mt-1">
                  {totals.reach.toLocaleString("es-CL")}
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <p className="text-xs text-slate-400">Clics generados</p>
                <p className="text-3xl font-bold mt-1">
                  {totals.clicks.toLocaleString("es-CL")}
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <p className="text-xs text-slate-400">Conversiones / Leads</p>
                <p className="text-3xl font-bold mt-1 text-emerald-300">
                  {totals.leadsGen.toLocaleString("es-CL")}
                </p>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-indigo-500/30 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <h3 className="font-semibold text-base">
                    Vista previa — Reporte Ejecutivo Mensual (con supervisión humana RN-13)
                  </h3>
                </div>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Imprimir / Guardar PDF
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-300 space-y-2">
                <p>
                  <strong>Resumen del período:</strong> Durante este mes se
                  alcanzaron{" "}
                  <strong>{totals.reach.toLocaleString("es-CL")} personas</strong>{" "}
                  y se generaron <strong>{totals.leadsGen} conversiones</strong>{" "}
                  directas entre las campañas activas.
                </p>
                <p>
                  <strong>Estado del flujo editorial:</strong>{" "}
                  {totals.approved} piezas ya cuentan con aprobación final del
                  cliente y {totals.pendingReview} se encuentran en proceso de
                  revisión.
                </p>
                <p className="text-xs text-slate-400 flex items-center gap-1.5 pt-1">
                  <Clock className="w-3.5 h-3.5" />
                  Este borrador requiere validación de un miembro de la agencia antes
                  de enviarse al cliente (RN-13).
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
