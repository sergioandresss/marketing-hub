import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await prisma.cliente.update({
      where: { id },
      data: {
        ...(typeof body.activo === "boolean" ? { activo: body.activo } : {}),
        ...(body.nombre ? { nombre: body.nombre.trim() } : {}),
        ...(body.rubro ? { rubro: body.rubro.trim() } : {}),
      },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error actualizando cliente:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el cliente." },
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
    await prisma.cliente.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando cliente:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el cliente." },
      { status: 500 }
    );
  }
}
