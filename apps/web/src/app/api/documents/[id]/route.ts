import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveRole } from "@/lib/apiAuth";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await resolveRole("OWNER", "ADMIN", "MEMBER", "SUPERADMIN");
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await context.params;

    const existente = await prisma.documento.findFirst({
      where: { id, agencyId: auth.user.agencyId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json(
        { error: "Documento no encontrado." },
        { status: 404 }
      );
    }

    await prisma.documento.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando documento:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el documento." },
      { status: 500 }
    );
  }
}
