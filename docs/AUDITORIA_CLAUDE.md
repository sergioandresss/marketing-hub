Diagnóstico: tienes un buen prototipo demostrable, pero todavía no está "casi terminado". De los 5 criterios del MVP (sección 8 de tus reglas), ninguno se cumple completo. Es una revisión del código que adjuntaste; no lo ejecuté.

1. Estado actual

Bien encaminado: reglas de negocio claras y numeradas, modelo de datos base coherente y un flujo visible de piezas, comentarios y leads.

Criterio MVP	Estado
Login y separación por agencia y cliente	No existe
Crear, comentar y aprobar piezas	Parcial
Subida de imágenes y videos	No existe
Leads con notificación	Guarda, no notifica
Copys con IA y reporte PDF	Sin IA; solo plantilla e impresión del navegador
2. Problemas críticos, en orden
Todo es público. No hay autenticación. GET /api/hub entrega leads, correos y datos de todos los clientes a cualquiera, y se puede crear o aprobar piezas sin sesión. Además, un comentario sin autor se atribuye al primer usuario cliente, aunque la pieza sea de otro cliente.
El flujo de aprobación no se valida en el servidor.
Una pieza aprobada se puede volver a cambiar por API (rompe RN-05).
Cualquier action distinta de APPROVE pide cambios y, si es inválida, se salta el comentario obligatorio.
No hay ruta para editar y reenviar una pieza, así que el ciclo queda cortado.
La "nueva versión" solo sube un número; no guarda el contenido anterior.
La base de datos no está lista para producción.
SQLite no persiste en hosting serverless como Vercel, y tu README plantea PostgreSQL.
ensureDemoData() puede sembrar datos falsos en producción.
ContentPiece y Comment no tienen agencyId (RN-01).
Fechas como texto y estados sin restricción.
El formulario de leads está desprotegido: sin validación de formato, límite de envíos ni anti-bot (RN-12).
El frontend es un solo componente. Landing y CRM comparten página, se pierde el SEO de la landing, y si /api/hub falla, la app probablemente se cae porque no revisa res.ok.
3. Hoja de ruta

Hazla en orden y no pongas dos agentes sobre los mismos archivos a la vez.

#	Herramienta	Tarea	Listo cuando
0	VS Code	Bajar ESLint a v9 (los plugins de Next que tienes no declaran soporte para v10), crear .env.example, agregar prisma generate al instalar	lint y build pasan
1	Kiro	Spec: PostgreSQL, migraciones, agencyId y seed solo en desarrollo	Base migrada desde cero
2	Kiro	Spec: autenticación, roles e invitaciones (RN-01 a 03)	Tests: el cliente A no ve nada del B
3	Kiro	Spec: máquina de estados, edición y versiones (RN-04 a 07)	Tests de transiciones inválidas
4	Antigravity	Separar el componente en rutas: landing, portal, CRM y reportes	Cada vista protegida según rol
5	Antigravity	Validación, anti-spam y aviso de leads (RN-11 y 12)	El lead llega y el admin recibe correo
6	Kiro y luego Antigravity	Subida de archivos (RN-09 y 10)	Sube desde el celular
7	Kiro y luego Antigravity	Copys con IA y reporte PDF (RN-13 a 15)	Borrador IA con revisión humana
En paralelo	VS Code	Estados de carga y error, evitar doble clic, fuente Geist (hoy la pisa Arial), iconos del manifest	Revisión visual
Al final	Gemini	Copys de la landing, README real, guía de despliegue	Coincide con lo construido

Hooks para Kiro: lint y chequeo de tipos al guardar, y tests de permisos al cerrar cada tarea. Pídele que lea apps/web/AGENTS.md, porque tu versión de Next.js tiene cambios importantes.

4. Rol y lo que me falta

Confirmado: yo priorizo, diseño y audito; la implementación va a las otras herramientas.

Para afinar, envíame:

La salida de npm run lint y npm run build
apps/web/prisma/migrations/, si existe
Dónde vas a desplegar (Vercel, VPS u otro)