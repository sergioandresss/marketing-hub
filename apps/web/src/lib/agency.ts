import { prisma } from "./prisma";

/**
 * Agencia por defecto transitoria (puente hasta el Paso 2, donde el agencyId
 * vendrá de la sesión autenticada). Garantiza que exista y devuelve su id.
 */
export async function getDefaultAgencyId(): Promise<string> {
  const agency = await prisma.agency.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default", nombre: "Agencia" },
  });
  return agency.id;
}
