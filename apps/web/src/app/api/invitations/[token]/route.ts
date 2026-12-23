import { NextRequest, NextResponse } from "next/server";
import { findValidInvitation } from "@/lib/auth";

/**
 * GET /api/invitations/:token — PÚBLICO.
 * Valida el token y devuelve datos no sensibles para pintar la página /invitar.
 * 404 si el token no existe, ya se usó o venció.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const inv = await findValidInvitation(token);

  if (!inv) {
    return NextResponse.json(
      { error: "La invitación no es válida o ya expiró." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    email: inv.email,
    role: inv.role,
    agencyNombre: inv.agency.portalName?.trim() || inv.agency.nombre,
    clienteNombre: inv.cliente?.nombre ?? null,
    expiresAt: inv.expiresAt,
  });
}
