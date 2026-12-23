import bcrypt from "bcryptjs";
import { PrismaClient, type UserRole } from "@prisma/client";
import { ensureDemoData } from "../src/lib/seed";

/**
 * Seed de desarrollo. Idempotente (usa upsert) y SEGURO:
 *  - Nunca corre con NODE_ENV === "production".
 *  - Las contraseñas se leen de variables de entorno (.env), nunca hardcodeadas.
 *
 * Crea 3 cuentas de prueba asociadas a la agencia "default" (ACTIVE):
 *   - SUPERADMIN  -> /superadmin, exento del kill switch
 *   - OWNER       -> /admin
 *   - CLIENT      -> /portal, vinculado a un Cliente de prueba
 *
 * Uso: npm run db:seed
 */

const prisma = new PrismaClient();

const BCRYPT_COST = 12;
const DEFAULT_AGENCY_ID = "default";
const DEMO_CLIENTE_ID = "cliente-demo-portal";

type CuentaSeed = {
  rol: UserRole;
  emailVar: string;
  passVar: string;
  nombre: string;
  clienteId: string | null;
};

const CUENTAS: CuentaSeed[] = [
  {
    rol: "SUPERADMIN",
    emailVar: "SEED_SUPERADMIN_EMAIL",
    passVar: "SEED_SUPERADMIN_PASSWORD",
    nombre: "Super Admin (Developer)",
    clienteId: null,
  },
  {
    rol: "OWNER",
    emailVar: "SEED_OWNER_EMAIL",
    passVar: "SEED_OWNER_PASSWORD",
    nombre: "Owner de Prueba",
    clienteId: null,
  },
  {
    rol: "CLIENT",
    emailVar: "SEED_CLIENT_EMAIL",
    passVar: "SEED_CLIENT_PASSWORD",
    nombre: "Cliente de Prueba",
    clienteId: DEMO_CLIENTE_ID,
  },
];

function leerCredencial(nombreVar: string): string {
  const valor = process.env[nombreVar];
  if (!valor || !valor.trim()) {
    throw new Error(
      `Falta la variable de entorno ${nombreVar}. Defínela en apps/web/.env ` +
        `(ver .env.example) antes de correr el seed.`
    );
  }
  return valor.trim();
}

async function seedCuentasDeMiPropiedad() {
  // La agencia "default" se deja en ACTIVE para poder usar /admin y /portal sin
  // tropezar con el kill switch. Desde /superadmin puedes cambiarla a TRIAL
  // (prueba de 7 días), SUSPENDED o EXPIRED para probar el bloqueo.
  // Nota: no forzamos el status en cada corrida (update: {}) para no pisar los
  // cambios que hagas manualmente desde la consola de superadmin.
  const agency = await prisma.agency.upsert({
    where: { id: DEFAULT_AGENCY_ID },
    update: {},
    create: { id: DEFAULT_AGENCY_ID, nombre: "Agencia", status: "ACTIVE" },
  });

  // Cliente de prueba para vincular la cuenta CLIENT (portal).
  await prisma.cliente.upsert({
    where: { id: DEMO_CLIENTE_ID },
    update: {},
    create: {
      id: DEMO_CLIENTE_ID,
      agencyId: agency.id,
      nombre: "Marca Demo (Portal)",
      rubro: "Cuenta de prueba",
      activo: true,
    },
  });

  // Publicaciones de ejemplo para el cliente del portal, de modo que la vista
  // /portal del usuario CLIENT no aparezca vacía. Idempotente (ids fijos).
  const pubsDemo = [
    {
      id: "pub-demo-portal-1",
      titulo: "Reel de bienvenida",
      canal: "Instagram",
      formato: "Reel",
      copy: "Presentamos la nueva campaña de temporada. ¿Aprobamos este corte?",
      estado: "POR_REVISAR" as const,
      fecha: new Date("2026-12-23"),
    },
    {
      id: "pub-demo-portal-2",
      titulo: "Carrusel de producto",
      canal: "Instagram",
      formato: "Carrusel",
      copy: "Tres piezas destacando beneficios. Desliza para revisar el orden.",
      estado: "CAMBIOS" as const,
      comentario: "Cambiemos la portada por la foto con mejor luz.",
      fecha: new Date("2026-12-24"),
    },
  ];

  for (const p of pubsDemo) {
    await prisma.publicacion.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        agencyId: agency.id,
        clienteId: DEMO_CLIENTE_ID,
        titulo: p.titulo,
        canal: p.canal,
        formato: p.formato,
        mediaUrl: "",
        copy: p.copy,
        fecha: p.fecha,
        estado: p.estado,
        comentario: p.comentario ?? "",
      },
    });
  }

  for (const cuenta of CUENTAS) {
    const email = leerCredencial(cuenta.emailVar).toLowerCase();
    const password = leerCredencial(cuenta.passVar);
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

    await prisma.user.upsert({
      where: { email },
      update: {
        passwordHash,
        role: cuenta.rol,
        nombre: cuenta.nombre,
        agencyId: agency.id,
        clienteId: cuenta.clienteId,
      },
      create: {
        email,
        passwordHash,
        role: cuenta.rol,
        nombre: cuenta.nombre,
        agencyId: agency.id,
        clienteId: cuenta.clienteId,
      },
    });

    console.log(`  ✓ ${cuenta.rol.padEnd(10)} ${email}`);
  }
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.log("Seed omitido: NODE_ENV === 'production'.");
    return;
  }

  // Datos de demostración (clientes/publicaciones/leads de ejemplo).
  await ensureDemoData();

  console.log("Cuentas de prueba (credenciales desde .env):");
  await seedCuentasDeMiPropiedad();

  console.log("Seed de desarrollo completado.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
