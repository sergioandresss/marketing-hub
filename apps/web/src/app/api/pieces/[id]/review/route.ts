import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { action, comment, authorId } = body as {
      action: "APPROVE" | "REQUEST_CHANGES";
      comment?: string;
      authorId?: string;
    };

    const existing = await prisma.contentPiece.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Pieza no encontrada" }, { status: 404 });
    }

    // RN-06: Obligatoriedad de motivo al solicitar cambios
    if (action === "REQUEST_CHANGES" && (!comment || comment.trim().length < 3)) {
      return NextResponse.json(
        {
          error:
            "Regla RN-06: Debes escribir un comentario explicando qué cambios necesitas.",
        },
        { status: 400 }
      );
    }

    const nextStatus = action === "APPROVE" ? "APROBADO" : "CAMBIOS_SOLICITADOS";
    const nextRound =
      action === "REQUEST_CHANGES" ? existing.revisionRound + 1 : existing.revisionRound;

    const updated = await prisma.contentPiece.update({
      where: { id },
      data: {
        status: nextStatus,
        revisionRound: nextRound,
        version: action === "REQUEST_CHANGES" ? existing.version + 1 : existing.version,
      },
    });

    if (comment && comment.trim()) {
      const fallbackUser =
        authorId ??
        (await prisma.user.findFirst({ where: { role: "CLIENT" } }))?.id ??
        (await prisma.user.findFirst())?.id;

      if (fallbackUser) {
        await prisma.comment.create({
          data: {
            pieceId: id,
            authorId: fallbackUser,
            body: comment.trim(),
          },
        });
      }
    }

    const fullPiece = await prisma.contentPiece.findUnique({
      where: { id: updated.id },
      include: {
        comments: {
          include: { author: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json(fullPiece);
  } catch (error) {
    console.error("Error actualizando revisión:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el estado de la pieza" },
      { status: 500 }
    );
  }
}
