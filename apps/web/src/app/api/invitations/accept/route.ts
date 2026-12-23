import { NextRequest, NextResponse } from "next/server";
import { AuthError, acceptInvitation } from "@/lib/auth";

/**
 * POST /api/invitations/accept — PÚBLICO.
 * El invitado define su contraseña. Crea su cuenta, marca el token como usado
 * e inicia sesión (cookie). Devuelve el rol para redirigir en el cliente.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const token = String(body?.token ?? "");
    const nombre = String(body?.nombre ?? "").trim();
    const password = String(body?.password ?? "");

    if (!token) {
      return NextResponse.json(
        { error: "Falta el token de invitación." },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 8 caracteres." },
        { status: 400 }
      );
    }

    const user = await acceptInvitation(token, nombre, password);

    return NextResponse.json({
      ok: true,
      role: user.role,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Error aceptando invitación:", error);
    return NextResponse.json(
      { error: "No se pudo completar el registro." },
      { status: 500 }
    );
  }
}
