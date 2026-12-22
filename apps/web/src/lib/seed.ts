import { prisma } from "./prisma";

let seedPromise: Promise<void> | null = null;

/**
 * Carga datos iniciales una única vez usando un lock en memoria para evitar duplicados.
 */
export async function ensureDemoData() {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    await prisma.configSitio.upsert({
      where: { id: "main" },
      update: {},
      create: { id: "main" },
    });

    const count = await prisma.cliente.count();
    if (count > 0) return;

    const cafe = await prisma.cliente.create({
      data: {
        nombre: "Café Altura",
        rubro: "Cafetería de especialidad",
        activo: true,
      },
    });

    const clinica = await prisma.cliente.create({
      data: {
        nombre: "Clínica Sonrisa",
        rubro: "Salud & Estética Dental",
        activo: true,
      },
    });

    await prisma.publicacion.createMany({
      data: [
        {
          clienteId: cafe.id,
          titulo: "Reel Cold Brew con Naranja",
          canal: "Instagram",
          formato: "Reel",
          mediaUrl:
            "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80",
          copy: "¿Calor en la ciudad? Prueba nuestro nuevo Cold Brew cítrico preparado en frío por 18 horas.",
          fecha: "2026-12-16",
          estado: "POR_REVISAR",
          comentario: "",
        },
        {
          clienteId: cafe.id,
          titulo: "Carrusel Origen del Grano",
          canal: "Instagram",
          formato: "Carrusel",
          mediaUrl:
            "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=80",
          copy: "Del productor directo a tu taza. Desliza para conocer nuestra cosecha de temporada.",
          fecha: "2026-12-18",
          estado: "APROBADO",
          comentario: "Excelente tono y fotos, ¡listo para publicar!",
        },
        {
          clienteId: cafe.id,
          titulo: "Anuncio Brunch Fin de Semana",
          canal: "Meta Ads",
          formato: "Anuncio",
          mediaUrl:
            "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80",
          copy: "Reserva tu mesa este sábado antes de las 11:00 y llévate el segundo cappuccino gratis.",
          fecha: "2026-12-19",
          estado: "CAMBIOS",
          comentario: "Cambiemos el horario a 'antes de las 12:00' para que alcance más gente.",
        },
        {
          clienteId: clinica.id,
          titulo: "Video Mitos del Blanqueamiento",
          canal: "TikTok",
          formato: "Reel",
          mediaUrl:
            "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=900&q=80",
          copy: "¿El blanqueamiento dental daña el esmalte? Te respondemos en 30 segundos.",
          fecha: "2026-12-17",
          estado: "POR_REVISAR",
          comentario: "",
        },
      ],
    });

    await prisma.lead.createMany({
      data: [
        {
          nombre: "Valentina Soto",
          email: "valentina@fitstudio.cl",
          empresa: "FitStudio Centro",
          servicio: "Redes Sociales + Meta Ads",
          mensaje: "Buscamos aumentar inscripciones mensuales para enero.",
          estado: "NUEVO",
        },
        {
          nombre: "Rodrigo Díaz",
          email: "rdiaz@inmobiliariasur.cl",
          empresa: "Inmobiliaria Sur",
          servicio: "Estrategia Digital",
          mensaje: "Queremos ordenar nuestras campañas de lanzamiento.",
          estado: "CONTACTADO",
        },
      ],
    });
  })();

  try {
    await seedPromise;
  } finally {
    seedPromise = null;
  }
}
