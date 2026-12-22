"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, LogOut } from "lucide-react";

export type Role = "SUPERADMIN" | "OWNER" | "ADMIN" | "MEMBER" | "CLIENT";

export type SesionUsuario = {
  id: string;
  email: string;
  nombre: string;
  role: Role;
  agencyId: string;
  clienteId: string | null;
};

export type SesionAgencia = {
  id: string;
  nombre: string;
  status: "TRIAL" | "ACTIVE" | "SUSPENDED" | "EXPIRED";
  trialEndsAt: string | null;
  plan: string | null;
  portalName: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
};

/** Colores por defecto del diseño actual (fallback cuando no hay branding). */
export const BRAND_DEFAULT_PRIMARY = "#111111";
export const BRAND_DEFAULT_SECONDARY = "#D7FF2F";

/**
 * Estilo con las variables CSS de marca. Úsalo en el contenedor raíz de la
 * página para que --brand-primary / --brand-secondary estén disponibles.
 */
export function brandStyle(agency: SesionAgencia): React.CSSProperties {
  return {
    ["--brand-primary" as string]: agency.primaryColor || BRAND_DEFAULT_PRIMARY,
    ["--brand-secondary" as string]:
      agency.secondaryColor || BRAND_DEFAULT_SECONDARY,
  };
}

type EstadoSesion =
  | { fase: "cargando" }
  | { fase: "bloqueada"; mensaje: string }
  | { fase: "ok"; user: SesionUsuario; agency: SesionAgencia };

/**
 * Hook de sesión para las páginas de cliente (/admin, /portal).
 * - Llama a /api/auth/me al montar.
 * - 401 -> redirige a /login?next=<ruta actual>.
 * - 403 -> estado "bloqueada" (suscripción pausada/vencida).
 * - ok  -> expone user y agency.
 */
export function useSesion(next: string) {
  const [estado, setEstado] = useState<EstadoSesion>({ fase: "cargando" });

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.status === 401) {
          window.location.assign(`/login?next=${encodeURIComponent(next)}`);
          return;
        }
        if (res.status === 403) {
          const json = await res.json().catch(() => ({}));
          if (!cancelado)
            setEstado({
              fase: "bloqueada",
              mensaje: json.error || "El acceso de tu cuenta está pausado.",
            });
          return;
        }
        const json = await res.json();
        if (!cancelado)
          setEstado({ fase: "ok", user: json.user, agency: json.agency });
      } catch {
        if (!cancelado)
          setEstado({
            fase: "bloqueada",
            mensaje: "No se pudo verificar la sesión. Revisa tu conexión.",
          });
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [next]);

  return estado;
}

export async function cerrarSesion() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  window.location.assign("/login");
}

const ROLE_LABEL: Record<Role, string> = {
  SUPERADMIN: "Super Admin",
  OWNER: "Dueño de agencia",
  ADMIN: "Administrador",
  MEMBER: "Equipo",
  CLIENT: "Cliente",
};

/**
 * Marca del portal: logo (si hay logoUrl) + nombre (portalName con fallback).
 * Si no hay branding, cae al nombre por defecto que se le pase.
 */
export function MarcaPortal({
  agency,
  fallback,
}: {
  agency: SesionAgencia;
  fallback: string;
}) {
  const nombre = agency.portalName?.trim() || fallback;
  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      {agency.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={agency.logoUrl}
          alt={nombre}
          className="h-7 w-7 rounded-lg object-contain bg-white border border-[#E5E2D9]"
        />
      ) : null}
      <span className="text-xl font-extrabold truncate">{nombre}</span>
    </span>
  );
}

/** Chip con el usuario/rol activo + botón de cerrar sesión. */
export function BarraSesion({ user }: { user: SesionUsuario }) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-right leading-tight hidden sm:block">
        <p className="text-xs font-bold">{user.nombre || user.email}</p>
        <p className="text-[11px] text-[#555]">{ROLE_LABEL[user.role]}</p>
      </div>
      <button
        onClick={cerrarSesion}
        className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-[#E5E2D9] inline-flex items-center gap-1 hover:bg-[#EAE6DC]"
      >
        <LogOut className="w-3.5 h-3.5" />
        Salir
      </button>
    </div>
  );
}

/** Pantalla de carga a página completa. */
export function PantallaCargando() {
  return (
    <div className="min-h-screen bg-[#F5F3EE] flex items-center justify-center text-sm text-[#555]">
      Verificando sesión…
    </div>
  );
}

/** Pantalla de suscripción pausada / vencida (estado 403). */
export function PantallaBloqueada({ mensaje }: { mensaje: string }) {
  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#111111] flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5E2D9] p-8 shadow-sm space-y-4 text-center">
        <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold">Suscripción pausada o vencida</h1>
        <p className="text-sm text-[#555]">{mensaje}</p>
        <p className="text-xs text-[#777]">
          Si crees que es un error, contacta al administrador de la plataforma para
          reactivar tu acceso.
        </p>
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            onClick={cerrarSesion}
            className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4 text-[#D7FF2F]" />
            Cerrar sesión
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full bg-[#F5F3EE] border border-[#D8D4C8] text-sm font-semibold"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
