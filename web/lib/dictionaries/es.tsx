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
    themes: { light: "Claro", dark: "Oscuro", system: "Automático" },
  },
  lede: {
    brazil: "Ballenas jorobadas en la costa brasileña",
    "south-atlantic": "Ballenas jorobadas entre la costa brasileña y la zona de alimentación de Georgia del Sur",
    world: "Ballenas jorobadas en las zonas de reproducción del mundo",
  },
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
    note: (since, south, southRecords): ReactNode => (
      <>
        La línea naranja discontinua une dónde se concentran los avistamientos de cada región desde {since} (su
        posición mediana), de sur a norte, en el orden en que la temporada alcanza su pico en cada una. Los tramos más
        tenues y finos se basan en menos registros: el sur ({south}) solo tiene {southRecords}. Es el{" "}
        <strong>desplazamiento observado de los avistamientos</strong>, construido a partir de registros dispersos,{" "}
        <strong>no de ballenas rastreadas</strong>, y no es una ruta prevista. Las islas oceánicas, como Fernando
        de Noronha, quedan fuera de la línea.
      </>
    ),
  },
  chart: {
    title: "Dónde se concentran los avistamientos de cada mes, de norte a sur",
    month: (month, centre, north, south, records) =>
      `${month}: centro en ${centre}, el 80 % central entre ${north} y ${south}, ${records} registros`,
    caption:
      "Barras: el 80 % central de los avistamientos de cada mes (percentiles 10 a 90 de la latitud). Puntos: centro mensual de todos los avistamientos. Números: registros por mes; las barras más tenues se basan en menos registros.",
  },
  calendar: {
    title: "Calendario por región",
    note: "Aquí cada región tiene su propia fila, y la temporada se lee como una ola que avanza hacia el norte: SC-RS y RJ-SP alcanzan su pico en julio, Abrolhos y SE-BA en agosto, y AL-RN, la más al norte, en septiembre.",
    region: "Región",
    records: (count) => `${count} registros`,
    cell: (region, month, share, records) => `${region}, ${month}: ${share} de los registros de la región (${records})`,
    legend: "Proporción de los registros de cada región",
    caption: (south, records) =>
      `Cada fila usa la escala de su propia región: compara los meses dentro de una fila, no las filas entre sí. El sur (${south}) solo tiene ${records} registros, así que su fila es más irregular; sus dos picos, julio y octubre, encajan con ballenas que pasan hacia el norte y regresan al sur, aunque los avistamientos también reflejan dónde mira la gente, no solo dónde están las ballenas.`,
    yearTitle: "El año en dos lugares",
    feedingGround: "Zona de alimentación",
    cycle:
      "Cada fila usa su propia escala. Las jorobadas se alimentan alrededor de las islas Georgias del Sur y Sandwich del Sur en el verano austral, de octubre a marzo, y se reúnen frente a Brasil en invierno, de junio a octubre, para aparearse y criar. La fila de la zona de alimentación cuenta todos los avistamientos de jorobada allí, no solo los de ballenas vistas también frente a Brasil.",
  },
  connections: {
    title: "Conexiones",
    sub: "El mismo individuo fotografiado frente a Brasil y en la zona de alimentación de las islas Georgias del Sur y Sandwich del Sur",
    count: "Conexiones",
    offBrazil: "Individuos frente a Brasil",
    feedingGround: "Individuos en la zona de alimentación",
    individualsNote: "Individuos fotoidentificados en cada lugar, todas las temporadas.",
    note: (
      <>
        Cada línea une los dos avistamientos más cercanos en el tiempo de un individuo.{" "}
        <strong>Sus dos extremos están confirmados; el camino entre ellos es desconocido.</strong> Solo cuentan
        coincidencias exactas de fotoidentificación, y la mayoría de las ballenas se fotografía en solo uno de los dos
        lugares. Una conexión aparece cuando uno de sus dos avistamientos cae en el Período, así que un extremo puede
        quedar fuera de él.
      </>
    ),
  },
  world: {
    title: "La Temporada en Ocho Zonas de Reproducción",
    sub: (since) => `Proporción de cada mes en los avistamientos de jorobada desde ${since}`,
    grounds: {
      brazil: "Brasil",
      gabon: "Golfo de Guinea / Gabón",
      madagascar: "Madagascar / Mozambique",
      "west-australia": "Australia Occidental",
      "east-australia": "Australia Oriental",
      "colombia-ecuador": "Colombia / Ecuador",
      hawaii: "Hawái",
      caribbean: "Caribe",
    },
    ground: "Zona de reproducción",
    sightings: (count) => `${count} avistamientos`,
    cell: (ground, month, share, sightings) => `${ground}, ${month}: ${share} de sus avistamientos (${sightings})`,
    legend: "Proporción de los avistamientos de cada zona de reproducción",
    hemisphere: (
      <>
        <strong>Hawái y el Caribe, las dos últimas filas, están en el hemisferio norte</strong>: allí el invierno va de
        enero a abril, así que su pico llega cuando las seis zonas del sur están tranquilas (junio a octubre), y al
        revés. Cada fila usa su propia escala.
      </>
    ),
    note: "Los conteos son avistamientos de GBIF por mes dentro de un rectángulo alrededor de cada zona de reproducción, así que también reflejan dónde mira la gente, no solo dónde están las ballenas.",
  },
  tracks: {
    title: "Rastreos satelitales",
    sub: "Otras poblaciones: de la Península Antártica al Pacífico, Australia y Oceanía",
    count: "Ballenas marcadas",
    years: "Años",
    note: (
      <>
        Cada línea es el rastreo satelital de una ballena marcada, una posición por día.{" "}
        <strong>Estas ballenas pertenecen a otras poblaciones, no son las vistas frente a Brasil.</strong> Existen
        rastreos de ballenas marcadas frente a Brasil, pero no están disponibles de forma abierta.
      </>
    ),
  },
  credits: {
    sightings: (gbif, license): ReactNode => (
      <>
        Avistamientos: datos de presencia de {gbif}, {license}.
      </>
    ),
    records: (contributors) => `Registros de ${contributors}.`,
    connections: (happywhale, gbif, license): ReactNode => (
      <>
        Conexiones: fotoidentificación de {happywhale} vía {gbif}, {license}.
      </>
    ),
    breeding: (gbif): ReactNode => (
      <>
        Zonas de reproducción: conteos mensuales de avistamientos de {gbif}, cada uno bajo la licencia de quien lo
        publicó (CC0, CC BY 4.0 o CC BY-NC 4.0).
      </>
    ),
    tracks: (raatd, license): ReactNode => (
      <>
        Rastreos: {raatd}, {license}. Ropert-Coudert Y et al. (2024). The Retrospective Analysis of Antarctic
        Tracking (Standardised) Data from the Scientific Committee on Antarctic Research. Versión 1.5. SCAR - AntOBIS.
      </>
    ),
    andOthers: "y otros",
    map: (openFreeMap, openMapTiles, osm): ReactNode => (
      <>
        Mapa: {openFreeMap}, {openMapTiles}, datos {osm}.
      </>
    ),
    osm: "© colaboradores de OpenStreetMap",
    generated: (date) => `Datos generados el ${date}.`,
  },
  filters: {
    title: "Filtros",
    area: "Área",
    areas: { brazil: "Brasil", "south-atlantic": "Atlántico Sur", world: "Mundo" },
    period: "Período",
    from: "Desde",
    to: "Hasta",
    periodHint: "Filtra los avistamientos, las conexiones y el calendario por región",
    notFiltered: "Todas las temporadas: no sigue el período",
    periodError: "No se pudieron cargar los avistamientos de este período; se muestran los más recientes.",
    onlyIn: { brazil: "Solo en el área Brasil", "south-atlantic": "Solo en el área Atlántico Sur", world: "Solo en el área Mundo" },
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
    seasonalHint: "Centros regionales en orden de pico, no una ruta",
    seasonalLegend: "Color y grosor: registros de cada tramo",
    fewerRecords: "Menos registros",
    moreRecords: "Más registros",
    connections: "Conexiones (fotoidentificación)",
    connectionsHint: (count) => `${count} individuos vistos en los dos lugares`,
    connectionsLegend: "Extremos confirmados, camino entre ellos desconocido",
    individual: (id) => `Individuo ${id}`,
    offBrazil: (date, place) => `Frente a Brasil: ${date}, ${place}`,
    inFeedingGround: (date) => `Zona de alimentación: ${date}`,
    tracks: "Rastreos satelitales",
    tracksHint: (count, years) => `${count} ballenas marcadas, ${years}`,
    tracksLegend: "Otras poblaciones, no las ballenas vistas frente a Brasil",
    tracksError: "No se pudieron cargar los rastreos. Recarga para intentarlo de nuevo.",
    trackYears: (years) => `Rastreo satelital, ${years}`,
  },
};
