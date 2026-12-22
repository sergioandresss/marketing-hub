import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDemoData } from "@/lib/seed";

export async function GET() {
  try {
    await ensureDemoData();

    const [clientes, publicaciones, leads, documentos, config] = await Promise.all([
      prisma.cliente.findMany({ orderBy: { creadoEn: "asc" } }),
      prisma.publicacion.findMany({
        include: { cliente: true },
        orderBy: { fecha: "asc" },
      }),
      prisma.lead.findMany({ orderBy: { creadoEn: "desc" } }),
      prisma.documento.findMany({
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
