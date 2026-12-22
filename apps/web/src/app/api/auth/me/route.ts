import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";

/**
 * GET /api/auth/me
 * Devuelve el usuario y el estado de su agencia si hay sesión válida; 401 si no.
 * No expone el passwordHash.
 */
export async function GET() {
  const ctx = await getSessionContext();

  if (!ctx) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const { user, agency } = ctx;

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      nombre: user.nombre,
      role: user.role,
      agencyId: user.agencyId,
      clienteId: user.clienteId,
    },
    agency: {
      id: agency.id,
      nombre: agency.nombre,
      status: agency.status,
      trialEndsAt: agency.trialEndsAt,
      plan: agency.plan,
      portalName: agency.portalName,
      logoUrl: agency.logoUrl,
      primaryColor: agency.primaryColor,
      secondaryColor: agency.secondaryColor,
    },
  });
}
