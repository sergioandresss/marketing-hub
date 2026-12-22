import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveAgencyActive } from "@/lib/apiAuth";

/**
 * GET /api/hub
 * Datos del panel/portal, aislados por agencia (y por cliente si el usuario
 * tiene rol CLIENT). Requiere sesión válida y agencia activa.
 */
export async function GET() {
  const auth = await resolveAgencyActive();
  if (auth instanceof NextResponse) return auth;
  const { user } = auth;

  try {
    const agencyId = user.agencyId;

    // Un CLIENT solo ve su propio cliente (RN-02). Los demás ven toda la agencia.
    const esCliente = user.role === "CLIENT";
    const clienteScope = esCliente ? { id: user.clienteId ?? "__none__" } : {};
    const pubDocScope = esCliente
      ? { clienteId: user.clienteId ?? "__none__" }
      : {};

    const [clientes, publicaciones, leads, documentos, config] = await Promise.all([
      prisma.cliente.findMany({
        where: { agencyId, ...clienteScope },
        orderBy: { creadoEn: "asc" },
      }),
      prisma.publicacion.findMany({
        where: { agencyId, ...pubDocScope },
        include: { cliente: true },
        orderBy: { fecha: "asc" },
      }),
      // Los leads son internos de la agencia: un CLIENT no los ve.
      esCliente
        ? Promise.resolve([])
        : prisma.lead.findMany({
            where: { agencyId },
            orderBy: { creadoEn: "desc" },
          }),
      prisma.documento.findMany({
        where: { agencyId, ...pubDocScope },
        include: { cliente: true },
        orderBy: { creadoEn: "desc" },
      }),
      prisma.configSitio.findUnique({ where: { id: "main" } }),
    ]);

    return NextResponse.json({
      clientes,
      publicaciones,
      leads,
      documentos,
      config,
    });
  } catch (error) {
    console.error("Error cargando datos:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los datos" },
      { status: 500 }
    );
  }
}
