import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDemoData } from "@/lib/seed";
import { resolveRole } from "@/lib/apiAuth";

// GET público: la landing muestra estos textos sin requerir sesión.
export async function GET() {
  try {
    await ensureDemoData();
    const config = await prisma.configSitio.findUnique({ where: { id: "main" } });
    return NextResponse.json(config);
  } catch (error) {
    console.error("Error leyendo configuración del sitio:", error);
    return NextResponse.json({ error: "Error cargando textos" }, { status: 500 });
  }
}

// PATCH privado: solo roles de administración de la agencia editan los textos.
export async function PATCH(request: NextRequest) {
  const auth = await resolveRole("OWNER", "ADMIN", "SUPERADMIN");
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const updated = await prisma.configSitio.upsert({
      where: { id: "main" },
      update: {
        ...(body.marcaNombre !== undefined ? { marcaNombre: body.marcaNombre } : {}),
        ...(body.subtituloHero !== undefined
          ? { subtituloHero: body.subtituloHero }
          : {}),
        ...(body.notaPapel !== undefined ? { notaPapel: body.notaPapel } : {}),
        ...(body.metrica1Valor !== undefined
          ? { metrica1Valor: body.metrica1Valor }
          : {}),
        ...(body.metrica1Texto !== undefined
          ? { metrica1Texto: body.metrica1Texto }
          : {}),
        ...(body.metrica2Valor !== undefined
          ? { metrica2Valor: body.metrica2Valor }
          : {}),
        ...(body.metrica2Texto !== undefined
          ? { metrica2Texto: body.metrica2Texto }
          : {}),
        ...(body.metrica3Valor !== undefined
          ? { metrica3Valor: body.metrica3Valor }
          : {}),
        ...(body.metrica3Texto !== undefined
          ? { metrica3Texto: body.metrica3Texto }
          : {}),
      },
      create: { id: "main" },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error guardando textos del sitio:", error);
    return NextResponse.json(
      { error: "No se pudieron guardar los textos." },
      { status: 500 }
    );
  }
}
