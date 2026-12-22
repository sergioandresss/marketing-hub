import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveRole } from "@/lib/apiAuth";

export async function POST(request: NextRequest) {
  const auth = await resolveRole("OWNER", "ADMIN", "MEMBER", "SUPERADMIN");
  if (auth instanceof NextResponse) return auth;

  try {
    const { nombre, rubro } = await request.json();
    if (!nombre || !rubro) {
      return NextResponse.json(
        { error: "Nombre y rubro son obligatorios." },
        { status: 400 }
      );
    }
    const cliente = await prisma.cliente.create({
      data: {
        agencyId: auth.user.agencyId,
        nombre: nombre.trim(),
        rubro: rubro.trim(),
        activo: true,
      },
    });
    return NextResponse.json(cliente, { status: 201 });
  } catch (error) {
    console.error("Error creando cliente:", error);
    return NextResponse.json(
      { error: "No se pudo crear el cliente." },
      { status: 500 }
    );
  }
}
