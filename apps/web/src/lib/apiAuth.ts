import "server-only";

import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";
import {
  AuthError,
  requireAgencyActive,
  requireRole,
  requireSession,
  requireSuperadmin,
  type SessionContext,
} from "./auth";

/**
 * Helpers para rutas /api/*: aplican la autorización y, ante un AuthError,
 * devuelven la respuesta JSON con el status correcto (401 / 403).
 *
 * Patrón de uso en una ruta:
 *
 *   const auth = await resolveAgencyActive();
 *   if (auth instanceof NextResponse) return auth; // 401 / 403 ya formado
 *   const { user, agency } = auth;
 */

function toResponse(error: unknown): NextResponse {
  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error("Error de autorización inesperado:", error);
  return NextResponse.json(
    { error: "Error de autorización." },
    { status: 500 }
  );
}

/** Solo exige sesión válida (401 si no hay). */
export async function resolveSession(): Promise<SessionContext | NextResponse> {
  try {
    return await requireSession();
  } catch (e) {
    return toResponse(e);
  }
}

/** Exige sesión + agencia activa (kill switch). 401 / 403. */
export async function resolveAgencyActive(): Promise<
  SessionContext | NextResponse
> {
  try {
    return await requireAgencyActive();
  } catch (e) {
    return toResponse(e);
  }
}

/** Exige sesión + agencia activa + uno de los roles indicados. */
export async function resolveRole(
  ...roles: UserRole[]
): Promise<SessionContext | NextResponse> {
  try {
    return await requireRole(...roles);
  } catch (e) {
    return toResponse(e);
  }
}

/** Exige rol SUPERADMIN (sin pasar por el kill switch). */
export async function resolveSuperadmin(): Promise<
  SessionContext | NextResponse
> {
  try {
    return await requireSuperadmin();
  } catch (e) {
    return toResponse(e);
  }
}
