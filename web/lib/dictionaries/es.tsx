import type { ReactNode } from "react";
import type { Dictionary } from "./en";

export const es: Dictionary = {
  meta: {
    title: "Belleias Watch – Ballenas jorobadas en Brasil",
    description: (season) =>
      `Avistamientos recientes de ballenas jorobadas en la costa brasileña, el desplazamiento estacional observado de los avistamientos y el pronóstico de la temporada ${season}.`,
  },
  settings: {
    language: "Idioma",
    theme: "Tema",
    themes: { light: "Claro", dark: "Oscuro", system: "Sistema" },
  },
  lede: "Ballenas jorobadas en la costa brasileña",
  forecast: {
    title: (season) => `Pronóstico de la temporada ${season}`,
    phases: { start: "Inicio", peak: "Pico", end: "Fin" },
    note: (level, errors) =>
      `Los rangos son intervalos del ${level}. Error típico en las pruebas retrospectivas: ±${errors} días (inicio / pico / fin).`,
  },
  population: {
    title: "Estimación de población",
    stock: "Costa brasileña (fotoidentificación, todas las regiones)",
    projection: (season) => `Proyección para ${season}`,
    growth: "Crecimiento anual",
    growthRange: (low, high) => `${low} a ${high}`,
    note: (photographed, survival, level) =>
      `Marcaje y reavistamiento a partir de ${photographed} ballenas fotoidentificadas, suponiendo una supervivencia anual del ${survival}. Los rangos son intervalos del ${level}.`,
  },
  seasonal: {
    title: "Sobre el desplazamiento estacional",
    note: (since): ReactNode => (
      <>
        La línea naranja discontinua une el centro mensual de todos los avistamientos desde {since}, de junio a
        noviembre. Es el <strong>desplazamiento observado de los avistamientos</strong>, construido a partir de
        registros dispersos, <strong>no de ballenas rastreadas</strong>, y no es una ruta prevista.
      </>
    ),
  },
  chart: {
    title: "Dónde se concentran los avistamientos de cada mes, de norte a sur",
    month: (month, centre, north, south, records) =>
      `${month}: centro en ${centre}, el 80 % central entre ${north} y ${south}, ${records} registros`,
    caption:
      "Barras: el 80 % central de los avistamientos de cada mes (percentiles 10 a 90 de la latitud). Puntos: centro mensual, los mismos puntos de la línea discontinua del mapa. Números: registros por mes; las barras más tenues se basan en menos registros.",
  },
  credits: {
    sightings: (gbif, license): ReactNode => (
      <>
        Avistamientos: datos de presencia de {gbif}, {license}.
      </>
    ),
    records: (contributors) => `Registros de ${contributors}.`,
    andOthers: "y otros",
    map: (openFreeMap, openMapTiles, osm): ReactNode => (
      <>
        Mapa: {openFreeMap}, {openMapTiles}, datos {osm}.
      </>
    ),
    osm: "© colaboradores de OpenStreetMap",
    generated: (date) => `Datos generados el ${date}.`,
  },
  map: {
    title: "Mapa de avistamientos de ballenas jorobadas en la costa brasileña",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    attribution: "Mostrar u ocultar créditos",
    loading: "Cargando el mapa…",
    error: "No se pudo cargar el mapa. Revisa tu conexión y vuelve a cargar la página.",
    layers: "Capas",
    latest: "Avistamientos recientes",
    latestHint: (count) => `${count} registros más recientes`,
    legend: "El color indica la antigüedad, del más reciente al más antiguo",
    seasonal: "Desplazamiento estacional (observado)",
    seasonalHint: "Centro mensual de los avistamientos, no una ruta",
  },
};
