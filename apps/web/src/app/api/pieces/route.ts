import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { campaignId, title, channel, format, copyText, scheduledDate } = body;

    if (!campaignId || !title || !channel || !format || !copyText || !scheduledDate) {
      return NextResponse.json(
        { error: "Todos los campos de la pieza son obligatorios" },
        { status: 400 }
      );
    }

    const piece = await prisma.contentPiece.create({
      data: {
        campaignId,
        title,
        channel,
        format,
        copyText,
        scheduledDate,
        status: "EN_REVISION",
        revisionRound: 1,
        version: 1,
      },
      include: {
        comments: { include: { author: true } },
      },
    });

    return NextResponse.json(piece, { status: 201 });
  } catch (error) {
    console.error("Error creando pieza:", error);
    return NextResponse.json(
      { error: "No se pudo crear la pieza de contenido" },
      { status: 500 }
    );
  }
}
