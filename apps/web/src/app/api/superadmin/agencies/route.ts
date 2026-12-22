import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveSuperadmin } from "@/lib/apiAuth";
import { trialEndFromNow } from "@/lib/auth";
import { AgencyStatus } from "@prisma/client";

/**
 * GET /api/superadmin/agencies
 * Lista todas las agencias con conteos básicos. Solo SUPERADMIN.
 */
export async function GET() {
  const auth = await resolveSuperadmin();
  if (auth instanceof NextResponse) return auth;

  const agencies = await prisma.agency.findMany({
    orderBy: { creadoEn: "desc" },
    select: {
      id: true,
      nombre: true,
      status: true,
      trialEndsAt: true,
      plan: true,
      portalName: true,
      logoUrl: true,
      primaryColor: true,
      secondaryColor: true,
      creadoEn: true,
      _count: { select: { usuarios: true, clientes: true } },
    },
  });

  return NextResponse.json({ agencies });
}

/**
 * POST /api/superadmin/agencies
 * Crea una agencia. Si nace en TRIAL sin fecha, se fija a +7 días.
 */
export async function POST(request: NextRequest) {
  const auth = await resolveSuperadmin();
  if (auth instanceof NextResponse) return auth;

  const body = await request.json().catch(() => null);
  const nombre = String(body?.nombre ?? "").trim();
  const plan = body?.plan ? String(body.plan).trim() : null;
  const statusRaw = String(body?.status ?? "TRIAL");

  if (!nombre) {
    return NextResponse.json(
      { error: "El nombre de la agencia es obligatorio." },
      { status: 400 }
    );
  }

  if (!(statusRaw in AgencyStatus)) {
    return NextResponse.json(
      { error: "Estado de agencia no válido." },
      { status: 400 }
    );
  }
  const status = statusRaw as AgencyStatus;

  // Trial por defecto a +7 días cuando nace en TRIAL sin fecha explícita.
  const trialEndsAt =
    status === "TRIAL"
      ? body?.trialEndsAt
        ? new Date(body.trialEndsAt)
        : trialEndFromNow()
      : null;

  const agency = await prisma.agency.create({
    data: { nombre, plan, status, trialEndsAt },
    select: {
      id: true,
      nombre: true,
      status: true,
      trialEndsAt: true,
      plan: true,
      creadoEn: true,
    },
  });

  return NextResponse.json({ agency }, { status: 201 });
}
