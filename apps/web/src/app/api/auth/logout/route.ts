import { NextResponse } from "next/server";
import { destroyCurrentSession } from "@/lib/auth";

/**
 * POST /api/auth/logout
 * Revoca la sesión actual (borra la fila Session) y limpia la cookie.
 */
export async function POST() {
  try {
    await destroyCurrentSession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en logout:", error);
    return NextResponse.json(
      { error: "No se pudo cerrar la sesión." },
      { status: 500 }
    );
  }
}
