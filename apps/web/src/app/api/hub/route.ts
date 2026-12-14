import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDemoData } from "@/lib/seed";

export async function GET() {
  try {
    const agency = await ensureDemoData();

    const [clients, campaigns, leads, users] = await Promise.all([
      prisma.client.findMany({
        where: { agencyId: agency.id },
        orderBy: { createdAt: "asc" },
      }),
      prisma.campaign.findMany({
        where: { agencyId: agency.id },
        include: {
          client: true,
          pieces: {
            include: {
              comments: {
                include: { author: true },
                orderBy: { createdAt: "asc" },
              },
            },
            orderBy: { scheduledDate: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.lead.findMany({
        where: { agencyId: agency.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { agencyId: agency.id },
      }),
    ]);

    return NextResponse.json({ agency, clients, campaigns, leads, users });
  } catch (error) {
    console.error("Error cargando datos del hub:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los datos de la plataforma" },
      { status: 500 }
    );
  }
}
