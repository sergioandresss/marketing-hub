# Documento de Definición y Reglas de Negocio
**Proyecto:** MarketingHub AI (Plataforma Web & App para Gestión de Marketing)  
**Versión:** 1.0  
**Fecha:** 2026-12-14  
**Estado:** Borrador inicial para validación con cliente / equipo  

---

## 1. Resumen Ejecutivo

**MarketingHub AI** es una plataforma digital (Web + App móvil/PWA) diseñada para que agencias de marketing, *community managers* y empresas gestionen de forma centralizada:
1. La captación de nuevos prospectos (*leads*) desde su sitio web.
2. La planificación, revisión y aprobación de piezas de contenido y campañas.
3. El intercambio ordenado de material multimedia con sus clientes.
4. La generación y entrega de reportes de rendimiento asistidos por Inteligencia Artificial.

El sistema está concebido bajo una arquitectura **multi-tenant** (multi-agencia), lo que permite operarlo inicialmente para una empresa/agencia específica y escalarlo posteriormente como producto **SaaS (Software as a Service)** comercializable a terceros.

---

## 2. Objetivos del Negocio

- **Eliminar la fricción operativa:** reemplazar aprobaciones informales por WhatsApp/correo por un flujo trazable con estados y fechas.
- **Reducir tiempos de entrega:** acelerar la redacción de copys y armado de reportes mensuales mediante asistentes de IA.
- **Mejorar la retención de clientes:** ofrecer un portal transparente donde el cliente perciba el valor y retorno de su inversión.
- **Monetización escalable:** habilitar cobros por suscripción mensual según plan, número de clientes activos y uso de IA.

---

## 3. Actores, Roles y Permisos (RBAC)

| Rol | Descripción | Permisos principales |
| :--- | :--- | :--- |
| **Super Admin (Plataforma)** | Dueño del SaaS | Gestiona agencias (tenants), planes de suscripción, límites y métricas globales. |
| **Admin de Agencia** | Dueño / Director de la agencia cliente | Configura marca blanca, invita usuarios de su equipo, crea clientes, gestiona facturación y aprueba publicaciones finales. |
| **Miembro de Equipo** | Community Manager, Diseñador, Media Buyer | Crea campañas, sube piezas, redacta copys (con o sin IA), responde comentarios y carga métricas. |
| **Cliente (Empresa)** | Usuario final contratante de la agencia | Visualiza su calendario, comenta piezas, **Aprueba** o **Solicita cambios**, sube material crudo y descarga reportes. No ve datos de otros clientes. |

---

## 4. Módulos Funcionales del Sistema

1. **Módulo Público (Landing + Cotizador):** presentación de servicios, portafolio y formulario de captación conectado al CRM de la agencia.
2. **Módulo de Gestión de Clientes y Marcas:** ficha de cada cliente con identidad visual, público objetivo, tono de comunicación (para IA) y canales activos.
3. **Módulo Editorial y Aprobaciones:** calendario de publicaciones, carga de creatividades, control de versiones y flujo de aprobación.
4. **Módulo de Repositorio Multimedia:** carpetas organizadas por campaña/mes donde el cliente sube insumos desde la App o Web.
5. **Módulo de Analítica y Reportes IA:** registro/sincronización de métricas clave y generación de resumen ejecutivo en PDF.
6. **Módulo de Notificaciones:** alertas por correo y notificaciones *push* (App/PWA).

---

## 5. Reglas de Negocio (RN)

### A. Aislamiento, Seguridad y Acceso
- **RN-01 (Aislamiento Multi-Tenant):** Ningún usuario de una agencia puede consultar, modificar ni listar información perteneciente a otra agencia. Todo registro operativo debe estar vinculado a un `agency_id`.
- **RN-02 (Aislamiento entre Clientes):** Un usuario con rol `Cliente` solo puede visualizar campañas, piezas, archivos y reportes asociados a su propio `client_id`.
- **RN-03 (Acceso por Invitación):** Los usuarios de equipo y clientes no se auto-registran libremente en una agencia; deben ser invitados mediante enlace único con expiración máxima de **72 horas**.

### B. Flujo de Contenidos y Aprobaciones
- **RN-04 (Ciclo de Vida de una Pieza):** Toda pieza de contenido sigue estrictamente los estados:
  `Borrador` → `En Revisión` → `Cambios Solicitados` | `Aprobado` → `Programado` → `Publicado`.
- **RN-05 (Bloqueo de Edición tras Aprobación):** Una vez que una pieza pasa a estado `Aprobado`, no puede ser editada silenciosamente. Cualquier modificación posterior exige crear una nueva versión y reiniciar el estado a `En Revisión`.
- **RN-06 (Obligatoriedad de Motivo en Rechazo):** El cliente no puede marcar una pieza como `Cambios Solicitados` sin ingresar al menos un comentario explicativo.
- **RN-07 (Límite de Rondas de Revisión — Configurable):** Por defecto, cada pieza incluye hasta **2 rondas de cambios** dentro del plan estándar del cliente. A partir de la 3.ª ronda, el sistema registra una alerta para la agencia (control de alcance).
- **RN-08 (Aprobación Tácita / SLA — Opcional por Agencia):** Si la agencia activa el SLA automático y el cliente no responde en **48 horas hábiles** antes de la fecha programada, el sistema enviará un recordatorio automático; la publicación automática sin aprobación solo ocurrirá si el cliente aceptó esa cláusula en su configuración.

### C. Carga de Material Multimedia
- **RN-09 (Validación de Archivos):** Todo archivo subido por el equipo o cliente debe validarse por formato permitido (`JPG`, `PNG`, `WEBP`, `MP4`, `MOV`, `PDF`) y tamaño máximo configurable por plan (ej. **100 MB** por archivo en plan estándar).
- **RN-10 (Trazabilidad):** Cada archivo conservado en el repositorio registra quién lo subió, fecha/hora y campaña asociada.

### D. Captación de Leads (Sitio Web)
- **RN-11 (Registro Inmediato de Leads):** Todo envío válido desde el formulario web o cotizador debe crear un registro en el CRM con estado `Nuevo` y disparar una notificación al `Admin de Agencia` en menos de **1 minuto**.
- **RN-12 (Protección Anti-Spam):** Los formularios públicos deben validar verificación anti-bot (ej. Turnstile/reCAPTCHA) y limitar envíos repetidos desde la misma IP.

### E. Uso de Inteligencia Artificial y Reportes
- **RN-13 (Supervisión Humana Obligatoria):** Ningún texto o reporte generado por IA se publica o envía automáticamente al cliente sin pasar primero por revisión y confirmación de un miembro de la agencia (`Borrador` → `En Revisión`).
- **RN-14 (Contexto de Marca):** Toda generación de copy con IA debe inyectar la guía de tono y restricciones definidas en la ficha del cliente (palabras prohibidas, público objetivo, idioma/modismos).
- **RN-15 (Cuota de IA por Plan):** El consumo de generaciones IA se contabiliza mensualmente por agencia según su plan contratado, reiniciándose cada ciclo de facturación.

### F. Planes, Límites y Facturación (Modelo SaaS)
- **RN-16 (Límites por Plan):**
  - **Plan Starter:** hasta 5 clientes activos, 2 miembros de equipo, 50 generaciones IA/mes.
  - **Plan Pro:** hasta 20 clientes activos, 10 miembros de equipo, 300 generaciones IA/mes, marca blanca y reportes PDF.
  - **Plan Enterprise / Agency Max:** clientes y equipo ilimitados según acuerdo, cuota IA extendida.
- **RN-17 (Suspensión por Impago):** Tras **7 días** de gracia luego del vencimiento de la suscripción sin pago, la cuenta pasa a modo **solo lectura** (se conservan datos por 60 días, pero no se pueden crear nuevas piezas ni usar IA hasta regularizar).

---

## 6. Reglas de Comunicación y Notificaciones

| Evento | Destinatario | Canal | Prioridad |
| :--- | :--- | :--- | :--- |
| Nueva pieza lista para revisar | Cliente | Push + Email | Alta |
| Cliente solicita cambios | Diseñador / CM asignado | Push + Panel | Alta |
| Cliente aprueba pieza | Equipo / Admin Agencia | Panel (y resumen diario) | Media |
| Nuevo Lead desde la web | Admin Agencia | Push + Email inmediato | Alta |
| Recordatorio de revisión (<24h de publicación) | Cliente | Push + Email | Alta |
| Reporte mensual disponible | Cliente | Email con enlace al portal | Media |

---

## 7. Indicadores Clave de Éxito (KPIs del Producto)

1. **Tiempo promedio de aprobación:** reducir el tiempo entre envío de pieza y aprobación del cliente a **< 24 horas**.
2. **Tasa de adopción del cliente:** > 80% de las aprobaciones realizadas dentro de la plataforma (fuera de WhatsApp).
3. **Ahorro operativo:** reducción de al menos **40%** en tiempo de redacción de copys y armado de reportes mensuales.
4. **Conversión de Leads Web:** porcentaje de visitantes del cotizador que agendan reunión o dejan datos completos.

---

## 8. Criterios de Aceptación del MVP (Versión 1.0)

El producto se considerará listo para piloto con el primer cliente real cuando cumpla:
- [ ] Registro e inicio de sesión seguro con separación estricta de datos por agencia y por cliente (`RN-01`, `RN-02`).
- [ ] Flujo completo de creación, comentario, solicitud de cambios y aprobación de piezas (`RN-04`, `RN-05`, `RN-06`).
- [ ] Subida funcional de imágenes y videos desde navegador móvil y escritorio (`RN-09`).
- [ ] Formulario web funcional que guarda leads y notifica al administrador (`RN-11`).
- [ ] Generación asistida por IA de copys con tono de marca y exportación de al menos 1 formato de reporte mensual en PDF (`RN-13`, `RN-14`).
