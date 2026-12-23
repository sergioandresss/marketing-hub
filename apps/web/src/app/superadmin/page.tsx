"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  CalendarClock,
  Link2,
  LogOut,
  Palette,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Timer,
} from "lucide-react";

type AgencyStatus = "TRIAL" | "ACTIVE" | "SUSPENDED" | "EXPIRED";

type Agency = {
  id: string;
  nombre: string;
  status: AgencyStatus;
  trialEndsAt: string | null;
  plan: string | null;
  portalName: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  creadoEn: string;
  _count: { usuarios: number; clientes: number };
};

type BrandingDraft = {
  portalName: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
};

const STATUS_BADGE: Record<AgencyStatus, string> = {
  ACTIVE: "bg-[#D7FF2F] text-[#111]",
  TRIAL: "bg-[#111111] text-[#D7FF2F]",
  SUSPENDED: "bg-rose-100 text-rose-800",
  EXPIRED: "bg-amber-100 text-amber-900",
};

const STATUS_LABEL: Record<AgencyStatus, string> = {
  ACTIVE: "Activa",
  TRIAL: "En prueba",
  SUSPENDED: "Suspendida",
  EXPIRED: "Vencida",
};

/** Acepta cadena vacía (sin logo) o una URL http(s) bien formada. */
function logoUrlValida(valor: string): boolean {
  const v = valor.trim();
  if (v === "") return true;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function fmtFecha(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("es", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function diasRestantes(iso: string | null): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "vencido";
  const dias = Math.ceil(ms / (24 * 60 * 60 * 1000));
  return `faltan ${dias} día${dias === 1 ? "" : "s"}`;
}

export default function SuperadminPage() {
  const [estado, setEstado] = useState<"cargando" | "ok" | "denegado">(
    "cargando"
  );
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    null
  );
  const [nuevaAgencia, setNuevaAgencia] = useState({ nombre: "", plan: "" });
  const [trabajando, setTrabajando] = useState<string | null>(null);
  const [invitando, setInvitando] = useState<string | null>(null);

  async function generarInvitacionOwner(a: Agency) {
    const email = prompt(
      `Correo del dueño (OWNER) que administrará la agencia "${a.nombre}":`
    );
    if (!email) return;
    setInvitando(a.id);
    try {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role: "OWNER", agencyId: a.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notificar("error", json.error || "No se pudo generar el enlace.");
        return;
      }
      await navigator.clipboard.writeText(json.url).catch(() => {});
      notificar("ok", "Enlace de acceso copiado (válido 48 h): " + json.url);
    } finally {
      setInvitando(null);
    }
  }
  // Edición de branding: agencia abierta + borrador de sus campos.
  const [brandingAbierto, setBrandingAbierto] = useState<string | null>(null);
  const [brandingDraft, setBrandingDraft] = useState<BrandingDraft>({
    portalName: "",
    logoUrl: "",
    primaryColor: "",
    secondaryColor: "",
  });

  function abrirBranding(a: Agency) {
    if (brandingAbierto === a.id) {
      setBrandingAbierto(null);
      return;
    }
    setBrandingAbierto(a.id);
    setBrandingDraft({
      portalName: a.portalName ?? "",
      logoUrl: a.logoUrl ?? "",
      primaryColor: a.primaryColor ?? "",
      secondaryColor: a.secondaryColor ?? "",
    });
  }

  async function guardarBranding(id: string) {
    if (!logoUrlValida(brandingDraft.logoUrl)) {
      notificar(
        "error",
        "La URL del logo no es válida. Déjala vacía o usa una dirección que empiece con http:// o https://"
      );
      return;
    }
    await accion(
      id,
      { action: "update", ...brandingDraft },
      "Branding actualizado."
    );
    setBrandingAbierto(null);
  }

  const cargar = useCallback(async () => {
    const res = await fetch("/api/superadmin/agencies", { cache: "no-store" });
    if (res.status === 401 || res.status === 403) {
      setEstado("denegado");
      return;
    }
    const json = await res.json();
    setAgencies(json.agencies ?? []);
    setEstado("ok");
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function notificar(tipo: "ok" | "error", texto: string) {
    setAviso({ tipo, texto });
  }

  async function accion(id: string, payload: Record<string, unknown>, msg: string) {
    setTrabajando(id);
    try {
      const res = await fetch(`/api/superadmin/agencies/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notificar("error", json.error || "No se pudo aplicar la acción.");
        return;
      }
      let extra = "";
      if (typeof json.revokedSessions === "number") {
        extra = ` (${json.revokedSessions} sesión/es cerradas)`;
      }
      notificar("ok", msg + extra);
      await cargar();
    } finally {
      setTrabajando(null);
    }
  }

  async function crearAgencia(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/superadmin/agencies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre: nuevaAgencia.nombre,
        plan: nuevaAgencia.plan || null,
        status: "TRIAL",
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      notificar("error", json.error || "No se pudo crear la agencia.");
      return;
    }
    setNuevaAgencia({ nombre: "", plan: "" });
    notificar("ok", "Agencia creada en prueba de 7 días.");
    await cargar();
  }

  async function cerrarSesion() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }

  if (estado === "cargando") {
    return (
      <div className="min-h-screen bg-[#F5F3EE] flex items-center justify-center text-sm text-[#555]">
        Cargando…
      </div>
    );
  }

  if (estado === "denegado") {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#111111] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-white rounded-xl border border-neutral-200 p-6 space-y-4 text-center">
          <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
            <Ban className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-extrabold">Acceso restringido</h1>
          <p className="text-sm text-[#555]">
            Esta consola está reservada al administrador de la plataforma.
          </p>
          <Link
            href="/login?next=/superadmin"
            className="inline-block px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold"
          >
            Iniciar sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#111111]">
      <div className="bg-[#111111] text-[#D7FF2F] text-xs py-2 px-4 text-center font-semibold">
        Consola de Plataforma · Control de Agencias (Super Admin)
      </div>

      <header className="bg-[#F5F3EE]/90 backdrop-blur border-b border-neutral-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-neutral-200 inline-flex items-center gap-1 hover:bg-[#EAE6DC]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Inicio
            </Link>
            <h1 className="text-xl font-extrabold inline-flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              Super Admin
            </h1>
          </div>
          <button
            onClick={cerrarSesion}
            className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-neutral-200 inline-flex items-center gap-1 hover:bg-[#EAE6DC]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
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

        {/* Crear agencia */}
        <form
          onSubmit={crearAgencia}
          className="p-5 rounded-xl bg-white border border-neutral-200 grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-center"
        >
          <input
            type="text"
            placeholder="Nombre de la nueva agencia"
            value={nuevaAgencia.nombre}
            onChange={(e) =>
              setNuevaAgencia({ ...nuevaAgencia, nombre: e.target.value })
            }
            className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
            required
          />
          <input
            type="text"
            placeholder="Plan (opcional)"
            value={nuevaAgencia.plan}
            onChange={(e) =>
              setNuevaAgencia({ ...nuevaAgencia, plan: e.target.value })
            }
            className="bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="py-2.5 px-4 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-[#D7FF2F]" />
            Crear (prueba 7 días)
          </button>
        </form>

        {/* Lista de agencias */}
        <div className="grid gap-3">
          {agencies.map((a) => {
            const busy = trabajando === a.id;
            return (
              <div
                key={a.id}
                className="p-4 rounded-xl bg-white border border-neutral-200 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base">{a.nombre}</h3>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_BADGE[a.status]}`}
                      >
                        {STATUS_LABEL[a.status]}
                      </span>
                      {a.plan && (
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F5F3EE] border border-neutral-200">
                          {a.plan}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#555]">
                      {a._count.usuarios} usuario(s) · {a._count.clientes} cliente(s) ·
                      ID: <code className="text-[11px]">{a.id}</code>
                    </p>
                    <p className="text-xs text-[#555] inline-flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Fin de prueba: {fmtFecha(a.trialEndsAt)}
                      {a.status === "TRIAL" && a.trialEndsAt && (
                        <span className="font-semibold">
                          ({diasRestantes(a.trialEndsAt)})
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-[#ECE9E0]">
                  <button
                    disabled={busy}
                    onClick={() =>
                      accion(a.id, { action: "activate" }, `"${a.nombre}" activada.`)
                    }
                    className="px-3.5 py-2 rounded-full bg-[#D7FF2F] text-[#111] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <PlayCircle className="w-4 h-4" />
                    Activar
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      accion(a.id, { action: "suspend" }, `"${a.nombre}" suspendida.`)
                    }
                    className="px-3.5 py-2 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Ban className="w-4 h-4" />
                    Suspender
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      accion(
                        a.id,
                        { action: "startTrial", days: 7 },
                        `"${a.nombre}" en prueba de 7 días.`
                      )
                    }
                    className="px-3.5 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Timer className="w-4 h-4 text-[#D7FF2F]" />
                    Prueba 7 días
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      accion(
                        a.id,
                        { action: "extendTrial", days: 7 },
                        `Prueba de "${a.nombre}" extendida 7 días.`
                      )
                    }
                    className="px-3.5 py-2 rounded-full bg-[#F5F3EE] border border-[#D8D4C8] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CalendarClock className="w-4 h-4" />
                    Extender +7
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      accion(
                        a.id,
                        { action: "revokeSessions" },
                        `Sesiones de "${a.nombre}" revocadas.`
                      )
                    }
                    className="px-3.5 py-2 rounded-full bg-white border border-[#D8D4C8] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Revocar sesiones
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => abrirBranding(a)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 hover:bg-neutral-50"
                  >
                    <Palette className="w-4 h-4" />
                    Branding
                  </button>
                  <button
                    disabled={invitando === a.id}
                    onClick={() => generarInvitacionOwner(a)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 hover:bg-neutral-50"
                  >
                    <Link2 className="w-4 h-4" />
                    Generar enlace de acceso
                  </button>
                </div>

                {brandingAbierto === a.id && (
                  <div className="pt-3 border-t border-[#ECE9E0] space-y-3">
                    <p className="text-xs font-bold text-[#555] inline-flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5" />
                      Branding del portal (opcional)
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <label className="text-xs font-semibold text-[#555] space-y-1">
                        Nombre del portal
                        <input
                          type="text"
                          placeholder="Ej. Panel de Mi Marca"
                          value={brandingDraft.portalName}
                          onChange={(e) =>
                            setBrandingDraft({
                              ...brandingDraft,
                              portalName: e.target.value,
                            })
                          }
                          className="w-full mt-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm font-normal"
                        />
                      </label>
                      <label className="text-xs font-semibold text-[#555] space-y-1">
                        URL del logo
                        <input
                          type="url"
                          placeholder="https://…/logo.png"
                          value={brandingDraft.logoUrl}
                          onChange={(e) =>
                            setBrandingDraft({
                              ...brandingDraft,
                              logoUrl: e.target.value,
                            })
                          }
                          className="w-full mt-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm font-normal"
                        />
                        {!logoUrlValida(brandingDraft.logoUrl) && (
                          <span className="block text-[11px] text-rose-700 font-medium">
                            Debe estar vacía o empezar con http:// o https://
                          </span>
                        )}
                      </label>
                      <label className="text-xs font-semibold text-[#555] space-y-1">
                        Color primario
                        <div className="flex items-center gap-2 mt-1">
                          <input
                            type="color"
                            value={brandingDraft.primaryColor || "#111111"}
                            onChange={(e) =>
                              setBrandingDraft({
                                ...brandingDraft,
                                primaryColor: e.target.value,
                              })
                            }
                            className="h-9 w-12 rounded-lg border border-[#DCD7CA] bg-white"
                          />
                          <input
                            type="text"
                            placeholder="#111111"
                            value={brandingDraft.primaryColor}
                            onChange={(e) =>
                              setBrandingDraft({
                                ...brandingDraft,
                                primaryColor: e.target.value,
                              })
                            }
                            className="flex-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm font-normal"
                          />
                        </div>
                      </label>
                      <label className="text-xs font-semibold text-[#555] space-y-1">
                        Color secundario (acento)
                        <div className="flex items-center gap-2 mt-1">
                          <input
                            type="color"
                            value={brandingDraft.secondaryColor || "#D7FF2F"}
                            onChange={(e) =>
                              setBrandingDraft({
                                ...brandingDraft,
                                secondaryColor: e.target.value,
                              })
                            }
                            className="h-9 w-12 rounded-lg border border-[#DCD7CA] bg-white"
                          />
                          <input
                            type="text"
                            placeholder="#D7FF2F"
                            value={brandingDraft.secondaryColor}
                            onChange={(e) =>
                              setBrandingDraft({
                                ...brandingDraft,
                                secondaryColor: e.target.value,
                              })
                            }
                            className="flex-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-3 py-2 text-sm font-normal"
                          />
                        </div>
                      </label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setBrandingAbierto(null)}
                        className="px-4 py-2 rounded-full bg-[#EFECE4] text-xs font-semibold"
                      >
                        Cancelar
                      </button>
                      <button
                        disabled={busy || !logoUrlValida(brandingDraft.logoUrl)}
                        onClick={() => guardarBranding(a.id)}
                        className="px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold disabled:opacity-50"
                      >
                        Guardar branding
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
