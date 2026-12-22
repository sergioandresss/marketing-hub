import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveRole } from "@/lib/apiAuth";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await resolveRole("OWNER", "ADMIN", "MEMBER", "SUPERADMIN");
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await context.params;
    const body = await request.json();

    const existente = await prisma.publicacion.findFirst({
      where: { id, agencyId: auth.user.agencyId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json(
        { error: "Publicación no encontrada." },
        { status: 404 }
      );
    }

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
  const auth = await resolveRole("OWNER", "ADMIN", "MEMBER", "SUPERADMIN");
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await context.params;

    const existente = await prisma.publicacion.findFirst({
      where: { id, agencyId: auth.user.agencyId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json(
        { error: "Publicación no encontrada." },
        { status: 404 }
      );
    }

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
