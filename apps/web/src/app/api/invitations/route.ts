import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveRole, resolveSuperadmin } from "@/lib/apiAuth";
import { createInvitation } from "@/lib/auth";

/**
 * POST /api/invitations
 * Genera un enlace de invitación (no envía correo todavía).
 *
 * Reglas:
 * - role = CLIENT: lo crean OWNER/ADMIN (o SUPERADMIN) para un cliente de SU
 *   agencia. Requiere clienteId perteneciente a esa agencia.
 * - role = OWNER: lo crea solo SUPERADMIN, indicando agencyId destino.
 *
 * Devuelve la URL /invitar?token=... (token en claro, solo en esta respuesta).
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const role = String(body?.role ?? "");

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json(
      { error: "Indica un correo válido." },
      { status: 400 }
    );
  }

  if (role !== "CLIENT" && role !== "OWNER") {
    return NextResponse.json(
      { error: "El rol de la invitación debe ser CLIENT u OWNER." },
      { status: 400 }
    );
  }

  let agencyId: string;
  let clienteId: string | null = null;

  if (role === "CLIENT") {
    const auth = await resolveRole("OWNER", "ADMIN", "SUPERADMIN");
    if (auth instanceof NextResponse) return auth;

    agencyId = auth.user.agencyId;
    clienteId = body?.clienteId ? String(body.clienteId) : null;
    if (!clienteId) {
      return NextResponse.json(
        { error: "Selecciona el cliente que podrá acceder al portal." },
        { status: 400 }
      );
    }
    const cliente = await prisma.cliente.findFirst({
      where: { id: clienteId, agencyId },
      select: { id: true },
    });
    if (!cliente) {
      return NextResponse.json(
        { error: "Cliente no encontrado en tu agencia." },
        { status: 404 }
      );
    }
  } else {
    // role === "OWNER": solo SUPERADMIN, agencia indicada en el body.
    const auth = await resolveSuperadmin();
    if (auth instanceof NextResponse) return auth;

    agencyId = String(body?.agencyId ?? "");
    if (!agencyId) {
      return NextResponse.json(
        { error: "Indica la agencia destino." },
        { status: 400 }
      );
    }
    const agency = await prisma.agency.findUnique({
      where: { id: agencyId },
      select: { id: true },
    });
    if (!agency) {
      return NextResponse.json(
        { error: "Agencia no encontrada." },
        { status: 404 }
      );
    }
  }

  // Evita invitar a un correo que ya tiene cuenta.
  const yaExiste = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (yaExiste) {
    return NextResponse.json(
      { error: "Ya existe una cuenta con ese correo." },
      { status: 409 }
    );
  }

  const { token, expiresAt } = await createInvitation({
    email,
    role,
    agencyId,
    clienteId,
  });

  const origin = request.nextUrl.origin;
  const url = `${origin}/invitar?token=${token}`;

  return NextResponse.json({ url, token, expiresAt }, { status: 201 });
}
