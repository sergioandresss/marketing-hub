import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { estado } = await request.json();
    const updated = await prisma.lead.update({
      where: { id },
      data: { estado },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error actualizando lead:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el prospecto." },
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
    await prisma.lead.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando lead:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el prospecto." },
      { status: 500 }
    );
  }
}
