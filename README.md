# MarketingHub AI — Plataforma Web & App para Agencias y Equipos de Marketing

> **Hub todo-en-uno para agencias de marketing, community managers y negocios**: centraliza la captación de leads, el calendario editorial, la aprobación de contenidos con clientes y los reportes de rendimiento con IA, en una experiencia Web + App instalable (PWA / Móvil).

---

## Tabla de Contenidos

1. [Problema que resuelve](#problema-que-resuelve)
2. [Propuesta de valor](#propuesta-de-valor)
3. [Funcionalidades principales](#funcionalidades-principales)
4. [Arquitectura sugerida](#arquitectura-sugerida)
5. [Stack tecnológico recomendado](#stack-tecnológico-recomendado)
6. [Modelo de negocio](#modelo-de-negocio)
7. [Roadmap del MVP](#roadmap-del-mvp)
8. [Estructura del repositorio](#estructura-del-repositorio)
9. [Instalación local](#instalación-local)
10. [Documentación de negocio](#documentación-de-negocio)

---

## Problema que resuelve

Las agencias pequeñas, freelancers y áreas de marketing suelen operar con herramientas fragmentadas:
- Aprobaciones de diseños y copys perdidas en chats de **WhatsApp**.
- Archivos crudos (fotos/videos) enviados por distintos medios sin orden ni carpeta.
- Clientes que no entienden si sus campañas funcionan porque reciben reportes técnicos difíciles de leer.
- Pérdida de tiempo redactando copys, guiones y reportes mensuales manualmente.

## Propuesta de valor

**MarketingHub AI** unifica la relación **Agencia ↔ Cliente** en un solo lugar:
- **Portal Web de Clientes:** calendario visual, aprobación de piezas en 1 clic, historial de cambios y métricas claras.
- **App Móvil / PWA:** notificaciones en tiempo real, subida rápida de material desde el celular y gestión ágil de tareas.
- **Copiloto IA:** generación de copys/guiones adaptados al tono de cada marca y resúmenes ejecutivos automáticos en PDF.
- **Diseño Multi-Agencia (Multi-Tenant):** pensado tanto para uso interno de una agencia como para comercializarse en formato **SaaS**.

---

## Funcionalidades principales

### 1. Sitio Web Público (Captación)
- Landing page moderna de la agencia / marca.
- Portafolio de casos de éxito y servicios.
- Calculadora estimada de planes / cotizador interactivo.
- Formulario de contacto conectado al CRM interno de *leads*.

### 2. Portal de Clientes (Web)
- **Calendario Editorial:** vista mensual y semanal de publicaciones programadas por canal (Instagram, TikTok, LinkedIn, Meta Ads, etc.).
- **Flujo de Aprobación:** cada pieza pasa por estados claros (`Borrador` → `En revisión` → `Cambios solicitados` → `Aprobado` → `Publicado`).
- **Feedback Contextual:** comentarios anclados a cada pieza (sin hilos perdidos en WhatsApp).
- **Dashboard de Resultados:** métricas clave (alcance, clics, leads, CPL, ROI) y exportación de **Reporte Mensual IA** en PDF.

### 3. App Móvil / PWA
- **Notificaciones Push:** alertas de piezas pendientes por aprobar, comentarios nuevos y llegada de nuevos leads.
- **Carga Rápida de Media:** el cliente sube fotos o videos desde su teléfono directo a la carpeta de la campaña correspondiente.
- **Vista de Tareas del Día:** checklist rápido para el equipo creativo y *community managers*.

### 4. Copiloto de Inteligencia Artificial
- Generación de variaciones de *copys*, *hooks* y guiones cortos según la **guía de tono de cada marca**.
- Resumen automático mensual con lenguaje ejecutivo (*qué funcionó, qué mejorar y próximos pasos*).

---

## Arquitectura sugerida

```text
+-------------------------------------------------------+
|              Clientes (Web + App / PWA)               |
|    Landing Pública | Portal Cliente | App Equipo      |
+---------------------------+---------------------------+
                            | HTTPS / REST / WebSockets
+---------------------------v---------------------------+
|               Backend API & Auth (Multi-Tenant)       |
|  - Autenticación y Roles (RBAC)                       |
|  - Motor de Flujos y Aprobaciones                     |
|  - Orquestador IA (Copys + Reportes PDF)              |
|  - Webhooks & Notificaciones Push                     |
+-------------+---------------------------+-------------+
              |                           |
+-------------v-------------+ +-----------v-------------+
|   Base de Datos (SQL)     | |  Almacenamiento Media   |
|   PostgreSQL (Multi-tenant| |  S3 / R2 / Supabase     |
|   con tenant_id / RLS)    | |  (Imágenes, Videos, PDF)|
+---------------------------+ +-------------------------+
```

---

## Stack tecnológico recomendado

| Capa | Tecnología sugerida | Motivo |
| :--- | :--- | :--- |
| **Frontend Web & PWA** | Next.js (React) + TypeScript + Tailwind CSS | SEO para la landing + portal rápido + instalable como PWA en iOS/Android |
| **App Móvil (opcional nativa)** | React Native + Expo | Reutiliza lógica TypeScript y permite notificaciones push nativas |
| **Backend / API** | Next.js API Routes o FastAPI (Python) | Rápido de iterar; FastAPI es ideal si escalas automatizaciones e IA |
| **Base de Datos & Auth** | PostgreSQL (Supabase o Neon) | Soporte nativo de Row-Level Security (RLS) para aislamiento por agencia/cliente |
| **Almacenamiento de Archivos** | Cloudflare R2 / AWS S3 / Supabase Storage | Almacenamiento económico para fotos, reels y reportes PDF |
| **IA** | Gemini API / OpenAI API | Generación de copys y resúmenes ejecutivos |

---

## Modelo de negocio

1. **Implementación a medida (Servicio / Marca Blanca):**
   - Venta directa a una agencia o empresa con su dominio, logo y colores.
   - Cobro por implementación + mantenimiento mensual.
2. **SaaS B2B (Suscripción por agencia):**
   - **Plan Starter:** hasta 5 clientes activos, portal de aprobaciones y calendario.
   - **Plan Pro:** hasta 20 clientes activos, Copiloto IA, reportes PDF automáticos y marca blanca.
   - **Plan Agency Max:** clientes ilimitados, múltiples miembros de equipo e integraciones externas.

---

## Roadmap del MVP

- [ ] **Fase 1 — Base Multi-Tenant & Auth:** registro de agencia, creación de clientes y roles (`Admin Agencia`, `Equipo`, `Cliente`).
- [ ] **Fase 2 — Calendario & Aprobaciones:** subida de piezas, estados de revisión y comentarios por publicación.
- [ ] **Fase 3 — Landing & CRM de Leads:** página pública conectada al panel de oportunidades.
- [ ] **Fase 4 — App / PWA & Notificaciones:** instalación móvil, carga de archivos desde cámara/galería y alertas.
- [ ] **Fase 5 — Copiloto IA & Reportes PDF:** generación de copys por marca y reporte mensual automatizado.

---

## Estructura del repositorio

```text
marketing-hub/
├── docs/
│   └── REGLAS_DE_NEGOCIO.md   # Documento formal de reglas de negocio y alcance
├── apps/
│   ├── web/                   # Landing pública + Portal de clientes (Next.js)
│   └── mobile/                # App móvil (Expo / React Native) [opcional]
├── packages/
│   └── shared/                # Tipos, validaciones y constantes compartidas
└── README.md
```

---

## Instalación local

> *Sección de referencia para cuando inicialices el código del proyecto.*

```bash
# 1. Clonar el repositorio
git clone https://github.com/<tu-usuario>/marketing-hub.git
cd marketing-hub

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.local

# 4. Iniciar entorno de desarrollo
npm run dev
```

---

## Documentación de negocio

Consulta el documento completo de alcance, roles, flujos operativos y reglas de negocio en:
- [`REGLAS_DE_NEGOCIO.md`](./REGLAS_DE_NEGOCIO.md)
