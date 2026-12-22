import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";

/**
 * POST /api/auth/login
 * Valida email + contraseña, crea la sesión (cookie HttpOnly) y devuelve
 * datos básicos del usuario (nunca el passwordHash).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email y contraseña son obligatorios." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { agency: true },
    });

    // Mensaje genérico para no revelar si el email existe.
    const credencialesInvalidas = NextResponse.json(
      { error: "Email o contraseña incorrectos." },
      { status: 401 }
    );

    if (!user) return credencialesInvalidas;

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return credencialesInvalidas;

    await createSession(user.id);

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
        id: user.agency.id,
        nombre: user.agency.nombre,
        status: user.agency.status,
      },
    });
  } catch (error) {
    console.error("Error en login:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar sesión." },
      { status: 500 }
    );
  }
}
