import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { clienteId, titulo, canal, formato, mediaUrl, copy, fecha } = body;

    if (!clienteId || !titulo || !canal || !formato || !copy || !fecha) {
      return NextResponse.json(
        { error: "Completa todos los campos obligatorios de la publicación." },
        { status: 400 }
      );
    }

    const pub = await prisma.publicacion.create({
      data: {
        clienteId,
        titulo,
        canal,
        formato,
        mediaUrl: mediaUrl?.trim() || "",
        copy,
        fecha,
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
