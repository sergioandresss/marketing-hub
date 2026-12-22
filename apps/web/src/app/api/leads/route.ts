import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultAgencyId } from "@/lib/agency";

/**
 * POST /api/leads — PÚBLICO.
 * Es el formulario de captación de la web (RN-11): cualquier visitante puede
 * enviarlo sin sesión. Se asocia a la agencia por defecto (puente hasta que la
 * landing sea multi-agencia). La gestión de leads (PATCH/DELETE y el listado en
 * /api/hub) sí está protegida por sesión + rol.
 */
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
