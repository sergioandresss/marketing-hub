"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";

type Role = "SUPERADMIN" | "OWNER" | "ADMIN" | "MEMBER" | "CLIENT";

/** Ruta por defecto según el rol cuando no hay ?next=. */
function destinoPorRol(role: Role): string {
  if (role === "SUPERADMIN") return "/superadmin";
  if (role === "CLIENT") return "/portal";
  return "/admin"; // OWNER, ADMIN, MEMBER
}

/** Solo permitimos redirecciones internas (evita open-redirect vía ?next=). */
function nextSeguro(next: string | null): string | null {
  if (!next) return null;
  if (!next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = nextSeguro(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(json.error || "No se pudo iniciar sesión.");
        return;
      }

      const role = json?.user?.role as Role | undefined;
      const destino = next ?? destinoPorRol(role ?? "MEMBER");
      // Navegación dura para que el servidor reciba la cookie recién puesta.
      window.location.assign(destino);
    } catch {
      setError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setCargando(false);
    }
  }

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
          <div className="w-10 h-10 rounded-full bg-[#111111] text-[#D7FF2F] flex items-center justify-center mb-3">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-extrabold">Iniciar sesión</h1>
          <p className="text-sm text-[#555]">
            Ingresa con tu correo y contraseña para acceder a tu panel.
          </p>
        </div>

        <form onSubmit={enviar} className="space-y-3">
          <div>
            <label htmlFor="email" className="text-xs font-semibold text-[#555]">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="tucorreo@dominio.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full mt-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-4 py-2.5 text-sm"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="text-xs font-semibold text-[#555]">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 bg-[#F5F3EE] border border-[#DCD7CA] rounded-xl px-4 py-2.5 text-sm"
              required
            />
          </div>

          {error && (
            <p className="text-xs text-rose-700 font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#2a2a2a] transition disabled:opacity-60"
          >
            {cargando ? "Ingresando..." : "Ingresar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5F3EE] flex items-center justify-center text-sm text-[#555]">
          Cargando...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
