import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveSuperadmin } from "@/lib/apiAuth";
import {
  TRIAL_DEFAULT_DAYS,
  revokeAllSessionsForAgency,
  trialEndFromNow,
} from "@/lib/auth";
import { AgencyStatus, Prisma } from "@prisma/client";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * PATCH /api/superadmin/agencies/:id
 * Acciones (campo "action"):
 *   - "setStatus"      { status }            cambia el estado
 *   - "startTrial"     { days? }             pasa a TRIAL con fin en +days (def. 7)
 *   - "extendTrial"    { days? }             suma days a la fecha de prueba (def. 7)
 *   - "activate"                             atajo -> ACTIVE
 *   - "suspend"                              atajo -> SUSPENDED
 *   - "revokeSessions"                       cierra todas las sesiones de la agencia
 *   - "update"         { nombre?, plan? }    edita campos básicos
 * Solo SUPERADMIN.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await resolveSuperadmin();
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const action = String(body?.action ?? "");

  const agency = await prisma.agency.findUnique({ where: { id } });
  if (!agency) {
    return NextResponse.json(
      { error: "Agencia no encontrada." },
      { status: 404 }
    );
  }

  const data: Prisma.AgencyUpdateInput = {};
  let revokedSessions: number | undefined;

  switch (action) {
    case "setStatus": {
      const statusRaw = String(body?.status ?? "");
      if (!(statusRaw in AgencyStatus)) {
        return NextResponse.json(
          { error: "Estado no válido." },
          { status: 400 }
        );
      }
      data.status = statusRaw as AgencyStatus;
      // Si pasa a TRIAL sin fecha vigente, le damos 7 días.
      if (
        statusRaw === "TRIAL" &&
        (!agency.trialEndsAt || agency.trialEndsAt.getTime() <= Date.now())
      ) {
        data.trialEndsAt = trialEndFromNow();
      }
      break;
    }
    case "activate":
      data.status = "ACTIVE";
      break;
    case "suspend":
      data.status = "SUSPENDED";
      break;
    case "startTrial": {
      const days = Number(body?.days) > 0 ? Number(body.days) : TRIAL_DEFAULT_DAYS;
      data.status = "TRIAL";
      data.trialEndsAt = trialEndFromNow(days);
      break;
    }
    case "extendTrial": {
      const days = Number(body?.days) > 0 ? Number(body.days) : TRIAL_DEFAULT_DAYS;
      // Extiende desde la fecha actual de prueba si sigue vigente; si no, desde hoy.
      const base =
        agency.trialEndsAt && agency.trialEndsAt.getTime() > Date.now()
          ? agency.trialEndsAt.getTime()
          : Date.now();
      data.status = "TRIAL";
      data.trialEndsAt = new Date(base + days * DAY_MS);
      break;
    }
    case "revokeSessions":
      revokedSessions = await revokeAllSessionsForAgency(id);
      break;
    case "update": {
      if (body?.nombre !== undefined) data.nombre = String(body.nombre).trim();
      if (body?.plan !== undefined)
        data.plan = body.plan ? String(body.plan).trim() : null;
      break;
    }
    default:
      return NextResponse.json(
        { error: "Acción no reconocida." },
        { status: 400 }
      );
  }

  const updated =
    Object.keys(data).length > 0
      ? await prisma.agency.update({
          where: { id },
          data,
          select: {
            id: true,
            nombre: true,
            status: true,
            trialEndsAt: true,
            plan: true,
            creadoEn: true,
            _count: { select: { usuarios: true, clientes: true } },
          },
        })
      : await prisma.agency.findUnique({
          where: { id },
          select: {
            id: true,
            nombre: true,
            status: true,
            trialEndsAt: true,
            plan: true,
            creadoEn: true,
            _count: { select: { usuarios: true, clientes: true } },
          },
        });

  return NextResponse.json({ agency: updated, revokedSessions });
}
