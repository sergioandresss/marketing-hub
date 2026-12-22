import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultAgencyId } from "@/lib/agency";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nombre, email, empresa, servicio, mensaje } = body;

    if (!nombre || !email || !empresa || !servicio) {
      return NextResponse.json(
        { error: "Nombre, correo, empresa y servicio son obligatorios." },
        { status: 400 }
      );
    }

    const agencyId = await getDefaultAgencyId();

    const lead = await prisma.lead.create({
      data: {
        agencyId,
        nombre,
        email,
        empresa,
        servicio,
        mensaje: mensaje || "",
        estado: "NUEVO",
      },
    });

    return NextResponse.json(lead, { status: 201 });
  } catch (error) {
    console.error("Error guardando lead:", error);
    return NextResponse.json(
      { error: "No se pudo enviar tu solicitud." },
      { status: 500 }
    );
  }
}
