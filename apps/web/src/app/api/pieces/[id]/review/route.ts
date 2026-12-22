import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveAgencyActive } from "@/lib/apiAuth";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await resolveAgencyActive();
  if (auth instanceof NextResponse) return auth;
  const { user } = auth;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { action, comentario } = body as {
      action: "APPROVE" | "REQUEST_CHANGES";
      comentario?: string;
    };

    if (action === "REQUEST_CHANGES" && (!comentario || comentario.trim().length < 3)) {
      return NextResponse.json(
        { error: "Escribe un comentario explicando qué cambios necesitas." },
        { status: 400 }
      );
    }

    // Aislamiento multi-tenant: la pieza debe ser de la agencia del usuario.
    const pieza = await prisma.publicacion.findFirst({
      where: { id, agencyId: user.agencyId },
      select: { id: true, clienteId: true },
    });
    if (!pieza) {
      return NextResponse.json(
        { error: "Publicación no encontrada." },
        { status: 404 }
      );
    }

    // Aislamiento entre clientes (RN-02): un CLIENT solo revisa sus piezas.
    if (user.role === "CLIENT" && user.clienteId !== pieza.clienteId) {
      return NextResponse.json(
        { error: "No puedes revisar piezas de otro cliente." },
        { status: 403 }
      );
    }

    const updated = await prisma.publicacion.update({
      where: { id },
      data: {
        estado: action === "APPROVE" ? "APROBADO" : "CAMBIOS",
        comentario: comentario?.trim() || "",
      },
      include: { cliente: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error actualizando publicación:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la publicación." },
      { status: 500 }
    );
  }
}
