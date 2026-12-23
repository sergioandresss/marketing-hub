"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Lock, XCircle } from "lucide-react";

type InvitacionInfo = {
  email: string;
  role: "OWNER" | "CLIENT";
  agencyNombre: string;
  clienteNombre: string | null;
  expiresAt: string;
};

function destinoPorRol(role: string): string {
  if (role === "CLIENT") return "/portal";
  return "/admin";
}

function InvitarForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";

  const [fase, setFase] = useState<"cargando" | "ok" | "invalida">("cargando");
  const [info, setInfo] = useState<InvitacionInfo | null>(null);
  const [nombre, setNombre] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!token) {
      setFase("invalida");
      return;
    }
    (async () => {
      const res = await fetch(`/api/invitations/${token}`, { cache: "no-store" });
      if (!res.ok) {
        setFase("invalida");
        return;
      }
      setInfo(await res.json());
      setFase("ok");
    })();
  }, [token]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== password2) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setEnviando(true);
    try {
      const res = await fetch("/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, nombre, password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "No se pudo completar el registro.");
        return;
      }
      window.location.assign(destinoPorRol(json.role));
    } catch {
      setError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (fase === "cargando") {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center text-sm text-neutral-500">
        Validando invitación…
      </div>
    );
  }

  if (fase === "invalida") {
    return (
      <div className="min-h-screen bg-neutral-50 text-neutral-900 flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-white rounded-xl border border-neutral-200 p-6 space-y-3 text-center">
          <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <XCircle className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold">Invitación no válida</h1>
          <p className="text-sm text-neutral-500">
            El enlace no existe, ya se usó o caducó (son válidos 48 horas). Pide uno
            nuevo a quien te invitó.
          </p>
          <Link
            href="/login"
            className="inline-block px-4 py-2 rounded-lg bg-neutral-900 text-white text-sm font-semibold"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-white rounded-xl border border-neutral-200 p-6 space-y-5">
        <div className="space-y-1">
          <div className="w-9 h-9 rounded-lg bg-neutral-900 text-white flex items-center justify-center mb-2">
            <Lock className="w-4 h-4" />
          </div>
          <h1 className="text-xl font-bold">Crea tu acceso</h1>
          <p className="text-sm text-neutral-500">
            Te invitaron a <strong>{info?.agencyNombre}</strong>
            {info?.role === "CLIENT" && info?.clienteNombre
              ? ` como cliente (${info.clienteNombre}).`
              : " como administrador."}
          </p>
        </div>

        <div className="text-xs bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-neutral-600">
          Cuenta: <strong>{info?.email}</strong>
        </div>

        <form onSubmit={enviar} className="space-y-3">
          <div>
            <label htmlFor="nombre" className="text-xs font-semibold text-neutral-600">
              Tu nombre
            </label>
            <input
              id="nombre"
              type="text"
              placeholder="Nombre y apellido"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full mt-1 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pass" className="text-xs font-semibold text-neutral-600">
              Contraseña (mín. 8 caracteres)
            </label>
            <input
              id="pass"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="pass2" className="text-xs font-semibold text-neutral-600">
              Repite la contraseña
            </label>
            <input
              id="pass2"
              type="password"
              autoComplete="new-password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              className="w-full mt-1 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-sm"
              required
            />
          </div>

          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="w-full py-2.5 rounded-lg bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            {enviando ? "Creando cuenta…" : "Crear cuenta y entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function InvitarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-neutral-50 flex items-center justify-center text-sm text-neutral-500">
          Cargando…
        </div>
      }
    >
      <InvitarForm />
    </Suspense>
  );
}
