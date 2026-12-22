import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Proxy (antes "middleware" en Next < 16).
 *
 * Hace solo una comprobación OPTIMISTA: si no existe la cookie de sesión,
 * redirige las páginas privadas a /login. NO valida la sesión contra la BD
 * ni aplica el kill switch aquí (la guía de Next desaconseja usar Proxy como
 * solución de sesión/autorización). La validación real —401/403, roles,
 * estado de la agencia— vive en src/lib/auth.ts y se aplica dentro de cada
 * ruta /api/* y de cada página en el servidor.
 */

const SESSION_COOKIE = "mh_session";

// Prefijos de página que requieren sesión.
const PROTECTED_PREFIXES = ["/admin", "/portal", "/superadmin"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const needsAuth = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!needsAuth) {
    return NextResponse.next();
  }

  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (hasSession) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Solo las páginas privadas. Excluimos /api, estáticos y assets para no
  // interferir con los endpoints (que se protegen por su cuenta) ni con
  // la carga de CSS/JS/imágenes.
  matcher: ["/admin/:path*", "/portal/:path*", "/superadmin/:path*"],
};
