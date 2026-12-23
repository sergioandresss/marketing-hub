import "server-only";

import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { Agency, User, UserRole } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Capa de autenticación del Paso 2.
 *
 * - Contraseñas: bcrypt (cost 12).
 * - Sesiones: token opaco aleatorio guardado en cookie HttpOnly; en BD solo
 *   persiste su hash (sha256 + SESSION_SECRET), de modo que una filtración de
 *   la base de datos no permite reconstruir cookies válidas.
 * - Revocación instantánea: borrar la fila Session invalida la cookie al momento.
 */

export const SESSION_COOKIE = "mh_session";
const SESSION_TTL_DAYS = 30;
const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
const BCRYPT_COST = 12;

/** Días de prueba por defecto para una agencia nueva o que pasa a TRIAL. */
export const TRIAL_DEFAULT_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Fecha de fin de prueba por defecto: hoy + TRIAL_DEFAULT_DAYS días. */
export function trialEndFromNow(days: number = TRIAL_DEFAULT_DAYS): Date {
  return new Date(Date.now() + days * DAY_MS);
}

/** True si la prueba sigue vigente (tiene fecha y aún no venció). */
export function trialVigente(trialEndsAt: Date | null): boolean {
  return trialEndsAt !== null && trialEndsAt.getTime() > Date.now();
}

/** Error tipado con el código HTTP que la ruta debe devolver (400 / 401 / 403). */
export class AuthError extends Error {
  status: 400 | 401 | 403;
  constructor(status: 400 | 401 | 403, message: string) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export type SessionContext = {
  user: User;
  agency: Agency;
};

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "SESSION_SECRET no está definido o es demasiado corto. Configúralo en .env."
    );
  }
  return secret;
}

/** Deriva el hash que se guarda en BD a partir del token en claro de la cookie. */
function hashToken(token: string): string {
  return createHash("sha256")
    .update(`${token}.${getSessionSecret()}`)
    .digest("hex");
}

// --- Contraseñas ---

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// --- Sesiones ---

/**
 * Crea una sesión en BD para el usuario y escribe la cookie HttpOnly.
 * Devuelve el token en claro por si se necesita (no se vuelve a exponer).
 */
export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt },
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure solo en producción: permite probar en http://localhost.
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

/** Revoca la sesión actual (si existe) y limpia la cookie. */
export async function destroyCurrentSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => {});
  }
  jar.delete(SESSION_COOKIE);
}

/** Revoca todas las sesiones de un usuario (logout global / superadmin). */
export async function revokeAllSessionsForUser(userId: string): Promise<number> {
  const res = await prisma.session.deleteMany({ where: { userId } });
  return res.count;
}

/**
 * Devuelve el hash del token de la sesión actual (según la cookie), o null si
 * no hay cookie. Útil para excluir la sesión propia al revocar en lote.
 */
export async function currentSessionTokenHash(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return token ? hashToken(token) : null;
}

/**
 * Revoca todas las sesiones de todos los usuarios de una agencia.
 * Si se pasa `exceptTokenHash`, esa sesión se conserva (p. ej. la del
 * SUPERADMIN que ejecuta la acción, para no cerrarse a sí mismo).
 */
export async function revokeAllSessionsForAgency(
  agencyId: string,
  exceptTokenHash?: string | null
): Promise<number> {
  const res = await prisma.session.deleteMany({
    where: {
      user: { agencyId },
      ...(exceptTokenHash ? { tokenHash: { not: exceptTokenHash } } : {}),
    },
  });
  return res.count;
}

/**
 * Lee y valida la sesión desde la cookie. No lanza: devuelve null si no hay
 * sesión válida. Borra de forma perezosa las sesiones vencidas.
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { agency: true } } },
  });

  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  const { agency, ...user } = session.user;
  return { user, agency };
}

// --- Autorización ---

/**
 * Exige una sesión válida. Lanza AuthError(401) si no hay sesión.
 */
export async function requireSession(): Promise<SessionContext> {
  const ctx = await getSessionContext();
  if (!ctx) {
    throw new AuthError(401, "No autenticado. Inicia sesión.");
  }
  return ctx;
}

const SUSPENDED_MSG =
  "El acceso de esta agencia está pausado o su suscripción venció. Contacta al administrador de la plataforma.";

/**
 * Kill switch de suscripción / prueba.
 *
 * Reglas:
 * - SUPERADMIN: exento (dueño de la plataforma).
 * - SUSPENDED o EXPIRED: 403.
 * - TRIAL sin trialEndsAt, o con trialEndsAt vencido: 403 (se marca EXPIRED).
 * - ACTIVE, o TRIAL con trialEndsAt futuro: pasa.
 *
 * Exige sesión primero (401 si no hay). Devuelve el contexto si todo está OK.
 */
export async function requireAgencyActive(): Promise<SessionContext> {
  const ctx = await requireSession();
  const { user, agency } = ctx;

  if (user.role === "SUPERADMIN") return ctx;

  if (agency.status === "SUSPENDED" || agency.status === "EXPIRED") {
    throw new AuthError(403, SUSPENDED_MSG);
  }

  if (agency.status === "TRIAL") {
    if (!trialVigente(agency.trialEndsAt)) {
      // Marca perezosa a EXPIRED para reflejar el fin de la prueba.
      await prisma.agency
        .update({ where: { id: agency.id }, data: { status: "EXPIRED" } })
        .catch(() => {});
      throw new AuthError(403, SUSPENDED_MSG);
    }
  }

  return ctx;
}

/**
 * Exige que el usuario tenga uno de los roles indicados (además de sesión +
 * agencia activa). Útil para endpoints de escritura o del panel admin.
 */
export async function requireRole(
  ...roles: UserRole[]
): Promise<SessionContext> {
  const ctx = await requireAgencyActive();
  if (!roles.includes(ctx.user.role)) {
    throw new AuthError(403, "No tienes permisos para esta acción.");
  }
  return ctx;
}

/** Exige rol SUPERADMIN. Solo exige sesión (no pasa por el kill switch). */
export async function requireSuperadmin(): Promise<SessionContext> {
  const ctx = await requireSession();
  if (ctx.user.role !== "SUPERADMIN") {
    throw new AuthError(403, "Ruta reservada al administrador de la plataforma.");
  }
  return ctx;
}

// --- Invitaciones de acceso ---

/** Horas de validez de un enlace de invitación. */
export const INVITATION_TTL_HOURS = 48;

export type InvitationCreateInput = {
  email: string;
  role: UserRole; // OWNER o CLIENT
  agencyId: string;
  clienteId?: string | null;
};

/**
 * Crea una invitación y devuelve el token en claro (para el enlace). En BD solo
 * se guarda su hash. Caduca en INVITATION_TTL_HOURS horas.
 */
export async function createInvitation(
  input: InvitationCreateInput
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + INVITATION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.invitationToken.create({
    data: {
      tokenHash: hashToken(token),
      email: input.email.trim().toLowerCase(),
      role: input.role,
      agencyId: input.agencyId,
      clienteId: input.clienteId ?? null,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

/**
 * Busca una invitación válida (existe, no usada, no vencida) por su token en
 * claro. Devuelve null si no aplica.
 */
export async function findValidInvitation(token: string) {
  if (!token) return null;
  const inv = await prisma.invitationToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { agency: true, cliente: true },
  });
  if (!inv) return null;
  if (inv.usedAt) return null;
  if (inv.expiresAt.getTime() <= Date.now()) return null;
  return inv;
}

/**
 * Consume una invitación: crea el usuario con la contraseña elegida, marca el
 * token como usado e inicia sesión. Todo en una transacción. Lanza AuthError
 * si la invitación no es válida o el email ya existe.
 */
export async function acceptInvitation(
  token: string,
  nombre: string,
  password: string
): Promise<User> {
  const inv = await findValidInvitation(token);
  if (!inv) {
    throw new AuthError(400, "La invitación no es válida o ya expiró.");
  }

  const yaExiste = await prisma.user.findUnique({
    where: { email: inv.email },
    select: { id: true },
  });
  if (yaExiste) {
    throw new AuthError(
      400,
      "Ya existe una cuenta con este correo. Inicia sesión."
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: inv.email,
        nombre: nombre.trim() || inv.email,
        passwordHash,
        role: inv.role,
        agencyId: inv.agencyId,
        clienteId: inv.role === "CLIENT" ? inv.clienteId : null,
      },
    });
    await tx.invitationToken.update({
      where: { id: inv.id },
      data: { usedAt: new Date() },
    });
    return created;
  });

  await createSession(user.id);
  return user;
}
