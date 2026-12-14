import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDemoData } from "@/lib/seed";

export async function POST(request: NextRequest) {
  try {
    const agency = await ensureDemoData();
    const body = await request.json();
    const { name, email, company, service, budget, message } = body;

    if (!name || !email || !company || !service) {
      return NextResponse.json(
        { error: "Nombre, correo, empresa y servicio son obligatorios" },
        { status: 400 }
      );
    }

    const lead = await prisma.lead.create({
      data: {
        agencyId: agency.id,
        name,
        email,
        company,
        service,
        budget: budget || "Por definir",
        message: message || "",
        status: "NUEVO",
      },
    });

    return NextResponse.json(lead, { status: 201 });
  } catch (error) {
    console.error("Error guardando lead:", error);
    return NextResponse.json(
      { error: "No se pudo registrar el prospecto" },
      { status: 500 }
    );
  }
}
