import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveAgencyActive } from "@/lib/apiAuth";

export async function POST(request: NextRequest) {
  const auth = await resolveAgencyActive();
  if (auth instanceof NextResponse) return auth;
  const { user } = auth;

  try {
    const body = await request.json();
    const { clienteId, titulo, canal, formato, mediaUrl, copy, fecha } = body;

    if (!clienteId || !titulo || !canal || !formato || !copy || !fecha) {
      return NextResponse.json(
        { error: "Completa todos los campos obligatorios de la publicación." },
        { status: 400 }
      );
    }

    const fechaDate = new Date(fecha);
    if (isNaN(fechaDate.getTime())) {
      return NextResponse.json(
        { error: "La fecha de la publicación no es válida." },
        { status: 400 }
      );
    }

    // Aislamiento multi-tenant: el cliente debe pertenecer a la agencia.
    const cliente = await prisma.cliente.findFirst({
      where: { id: clienteId, agencyId: user.agencyId },
      select: { id: true },
    });
    if (!cliente) {
      return NextResponse.json(
        { error: "Cliente no encontrado." },
        { status: 404 }
      );
    }

    // Aislamiento entre clientes (RN-02): un usuario CLIENT solo opera sobre su
    // propio cliente.
    if (user.role === "CLIENT" && user.clienteId !== clienteId) {
      return NextResponse.json(
        { error: "No puedes crear piezas para otro cliente." },
        { status: 403 }
      );
    }

    const pub = await prisma.publicacion.create({
      data: {
        agencyId: user.agencyId,
        clienteId,
        titulo,
        canal,
        formato,
        mediaUrl: mediaUrl?.trim() || "",
        copy,
        fecha: fechaDate,
        estado: "POR_REVISAR",
      },
      include: { cliente: true },
    });

    return NextResponse.json(pub, { status: 201 });
  } catch (error) {
    console.error("Error creando publicación:", error);
    return NextResponse.json(
      { error: "No se pudo crear la publicación." },
      { status: 500 }
    );
  }
}
