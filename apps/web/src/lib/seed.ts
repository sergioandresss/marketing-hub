import { prisma } from "./prisma";

/**
 * Inicializa datos de demostración en español la primera vez que se consulta la base de datos.
 */
export async function ensureDemoData() {
  const existing = await prisma.agency.findFirst();
  if (existing) return existing;

  const agency = await prisma.agency.create({
    data: {
      name: "Pulso Digital Studio",
      slug: "pulso-digital",
      plan: "PRO",
      primaryColor: "#6366f1",
    },
  });

  const client1 = await prisma.client.create({
    data: {
      agencyId: agency.id,
      name: "Café Altura",
      industry: "Gastronomía & Cafetería",
      brandTone: "Cálido, cercano, amante del café de especialidad",
      channels: "Instagram, TikTok, Meta Ads",
    },
  });

  const client2 = await prisma.client.create({
    data: {
      agencyId: agency.id,
      name: "Clínica Sonrisa",
      industry: "Salud & Estética Dental",
      brandTone: "Profesional, confiable y educativo",
      channels: "Instagram, Google Ads, LinkedIn",
    },
  });

  const adminUser = await prisma.user.create({
    data: {
      agencyId: agency.id,
      name: "Camila Rojas (Directora)",
      email: "camila@pulsodigital.cl",
      role: "AGENCY_ADMIN",
    },
  });

  const clientUser = await prisma.user.create({
    data: {
      agencyId: agency.id,
      clientId: client1.id,
      name: "Martín Vega (Café Altura)",
      email: "martin@cafealtura.cl",
      role: "CLIENT",
    },
  });

  const campaign1 = await prisma.campaign.create({
    data: {
      agencyId: agency.id,
      clientId: client1.id,
      title: "Lanzamiento Menú Verano",
      objective: "Tráfico a tienda y pedidos por WhatsApp",
      month: "Diciembre 2026",
      reach: 42800,
      clicks: 1940,
      leadsGen: 138,
    },
  });

  const campaign2 = await prisma.campaign.create({
    data: {
      agencyId: agency.id,
      clientId: client2.id,
      title: "Campaña Blanqueamiento 2x1",
      objective: "Generación de citas agendadas",
      month: "Diciembre 2026",
      reach: 28500,
      clicks: 1120,
      leadsGen: 64,
    },
  });

  const piece1 = await prisma.contentPiece.create({
    data: {
      campaignId: campaign1.id,
      title: "Reel Cold Brew con Naranja",
      channel: "Instagram",
      format: "Reel",
      copyText:
        "¿Calor en la ciudad? ☀️ Prueba nuestro nuevo Cold Brew cítrico preparado en frío por 18 horas. Pídelo hoy con 20% off mostrando este Reel.",
      scheduledDate: "2026-12-16",
      status: "EN_REVISION",
      revisionRound: 1,
      version: 1,
    },
  });

  await prisma.contentPiece.create({
    data: {
      campaignId: campaign1.id,
      title: "Carrusel Origen del Grano",
      channel: "Instagram",
      format: "Carrusel",
      copyText:
        "Del productor directo a tu taza ☕✨ Desliza para conocer las notas de cacao y avellana de nuestra cosecha de temporada.",
      scheduledDate: "2026-12-18",
      status: "APROBADO",
      revisionRound: 1,
      version: 1,
    },
  });

  const piece3 = await prisma.contentPiece.create({
    data: {
      campaignId: campaign1.id,
      title: "Anuncio Promo Brunch Fin de Semana",
      channel: "Meta Ads",
      format: "Anuncio",
      copyText:
        "Reserva tu mesa este sábado y domingo antes de las 11:00 y llévate el segundo cappuccino gratis.",
      scheduledDate: "2026-12-19",
      status: "CAMBIOS_SOLICITADOS",
      revisionRound: 2,
      version: 2,
    },
  });

  await prisma.contentPiece.create({
    data: {
      campaignId: campaign2.id,
      title: "Video Mitos del Blanqueamiento",
      channel: "TikTok",
      format: "Reel",
      copyText:
        "¿El blanqueamiento dental daña el esmalte? 🦷 Te respondemos en 30 segundos junto a nuestro equipo de especialistas.",
      scheduledDate: "2026-12-17",
      status: "EN_REVISION",
      revisionRound: 1,
      version: 1,
    },
  });

  await prisma.comment.createMany({
    data: [
      {
        pieceId: piece1.id,
        authorId: adminUser.id,
        body: "Hola Martín, te dejamos la primera propuesta del Reel de verano. ¿Qué te parece el copy?",
      },
      {
        pieceId: piece3.id,
        authorId: clientUser.id,
        body: "Me gusta la idea, pero cambiemos el horario a 'antes de las 12:00' para que alcance más gente.",
      },
    ],
  });

  await prisma.lead.createMany({
    data: [
      {
        agencyId: agency.id,
        name: "Valentina Soto",
        email: "valentina@fitstudio.cl",
        company: "FitStudio Centro",
        service: "Gestión de Redes + Meta Ads",
        budget: "$500 - $1.000 USD/mes",
        message: "Buscamos aumentar inscripciones mensuales para enero.",
        status: "NUEVO",
      },
      {
        agencyId: agency.id,
        name: "Rodrigo Díaz",
        email: "rdiaz@inmobiliariasur.cl",
        company: "Inmobiliaria Sur",
        service: "Campañas de Leads + Portal",
        budget: "$1.000+ USD/mes",
        message: "Necesitamos orden para aprobar piezas de 3 proyectos distintos.",
        status: "CONTACTADO",
      },
    ],
  });

  return agency;
}
