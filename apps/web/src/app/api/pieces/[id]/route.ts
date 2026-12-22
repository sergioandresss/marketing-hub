import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await prisma.publicacion.update({
      where: { id },
      data: {
        ...(body.titulo !== undefined ? { titulo: body.titulo } : {}),
        ...(body.copy !== undefined ? { copy: body.copy } : {}),
        ...(body.canal !== undefined ? { canal: body.canal } : {}),
        ...(body.formato !== undefined ? { formato: body.formato } : {}),
        ...(body.fecha !== undefined ? { fecha: body.fecha } : {}),
        ...(body.mediaUrl !== undefined ? { mediaUrl: body.mediaUrl } : {}),
        ...(body.estado !== undefined ? { estado: body.estado } : {}),
      },
      include: { cliente: true },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error editando publicación:", error);
    return NextResponse.json(
      { error: "No se pudo editar la publicación." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.publicacion.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando publicación:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la publicación." },
      { status: 500 }
    );
  }
}
