import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { resolveRole } from "@/lib/apiAuth";
import { TipoDocumento } from "@prisma/client";

const TIPOS_VALIDOS = Object.values(TipoDocumento) as TipoDocumento[];

export async function POST(request: NextRequest) {
  const auth = await resolveRole("OWNER", "ADMIN", "MEMBER", "SUPERADMIN");
  if (auth instanceof NextResponse) return auth;

  try {
    const formData = await request.formData();
    const titulo = String(formData.get("titulo") || "").trim();
    const tipo = String(formData.get("tipo") || "Contrato").trim();
    const clienteIdRaw = String(formData.get("clienteId") || "").trim();
    const clienteId = clienteIdRaw && clienteIdRaw !== "GENERAL" ? clienteIdRaw : null;
    const externalUrl = String(formData.get("externalUrl") || "").trim();
    const file = formData.get("file") as File | null;

    if (!titulo) {
      return NextResponse.json(
        { error: "El título del documento es obligatorio." },
        { status: 400 }
      );
    }

    if (!(TIPOS_VALIDOS as string[]).includes(tipo)) {
      return NextResponse.json(
        { error: "Tipo de documento no válido." },
        { status: 400 }
      );
    }

    let archivoUrl = externalUrl;

    if (file && file.size > 0) {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadsDir, { recursive: true });
      const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadsDir, safeName), buffer);
      archivoUrl = `/uploads/${safeName}`;
    }

    if (!archivoUrl) {
      return NextResponse.json(
        { error: "Sube un archivo desde tu PC o pega un enlace." },
        { status: 400 }
      );
    }

    const agencyId = auth.user.agencyId;

    // Si el documento se asocia a un cliente, debe ser de la misma agencia.
    if (clienteId) {
      const cliente = await prisma.cliente.findFirst({
        where: { id: clienteId, agencyId },
        select: { id: true },
      });
      if (!cliente) {
        return NextResponse.json(
          { error: "Cliente no encontrado." },
          { status: 404 }
        );
      }
    }

    const doc = await prisma.documento.create({
      data: {
        titulo,
        tipo: tipo as TipoDocumento,
        clienteId,
        archivoUrl,
        agencyId,
      },
      include: { cliente: true },
    });

    return NextResponse.json(doc, { status: 201 });
  } catch (error) {
    console.error("Error subiendo documento:", error);
    return NextResponse.json(
      { error: "No se pudo guardar el documento." },
      { status: 500 }
    );
  }
}
