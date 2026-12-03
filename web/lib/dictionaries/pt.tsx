import type { ReactNode } from "react";
import type { Dictionary } from "./en";

export const pt: Dictionary = {
  meta: {
    title: "Belleias Watch – Baleias-jubarte no Brasil",
    description: (season) =>
      `Avistamentos recentes de baleias-jubarte no litoral brasileiro, o deslocamento sazonal observado dos avistamentos e a previsão da temporada de ${season}.`,
  },
  settings: {
    language: "Idioma",
    theme: "Tema",
    themes: { light: "Claro", dark: "Escuro", system: "Sistema" },
  },
  lede: "Baleias-jubarte no litoral brasileiro",
  forecast: {
    title: (season) => `Previsão da temporada ${season}`,
    phases: { start: "Início", peak: "Pico", end: "Fim" },
    note: (level, errors) =>
      `As faixas são intervalos de ${level}. Erro típico nos testes retroativos: ±${errors} dias (início / pico / fim).`,
  },
  population: {
    title: "Estimativa populacional",
    stock: "Litoral brasileiro (foto-identificação, todas as regiões)",
    projection: (season) => `Projeção para ${season}`,
    growth: "Crescimento anual",
    growthRange: (low, high) => `${low} a ${high}`,
    note: (photographed, survival, level) =>
      `Marcação e reavistamento a partir de ${photographed} baleias foto-identificadas, assumindo sobrevivência anual de ${survival}. As faixas são intervalos de ${level}.`,
  },
  seasonal: {
    title: "Sobre o deslocamento sazonal",
    note: (since): ReactNode => (
      <>
        A linha laranja tracejada liga o centro mensal de todos os avistamentos desde {since}, de junho a novembro.
        Ela mostra o <strong>deslocamento observado dos avistamentos</strong>, calculado a partir de registros
        dispersos, <strong>não de baleias rastreadas</strong>, e não é uma previsão de rota.
      </>
    ),
  },
  chart: {
    title: "Onde ficam os avistamentos de cada mês, de norte a sul",
    month: (month, centre, north, south, records) =>
      `${month}: centro em ${centre}, os 80% centrais entre ${north} e ${south}, ${records} registros`,
    caption:
      "Barras: os 80% centrais dos avistamentos de cada mês (percentis 10 a 90 da latitude). Pontos: centro mensal, os mesmos pontos da linha tracejada no mapa. Números: registros por mês; barras mais apagadas se apoiam em menos registros.",
  },
  credits: {
    sightings: (gbif, license): ReactNode => (
      <>
        Avistamentos: dados de ocorrência do {gbif}, {license}.
      </>
    ),
    records: (contributors) => `Registros de ${contributors}.`,
    andOthers: "e outros",
    map: (openFreeMap, openMapTiles, osm): ReactNode => (
      <>
        Mapa: {openFreeMap}, {openMapTiles}, dados {osm}.
      </>
    ),
    osm: "© colaboradores do OpenStreetMap",
    generated: (date) => `Dados gerados em ${date}.`,
  },
  map: {
    title: "Mapa de avistamentos de baleias-jubarte no litoral brasileiro",
    zoomIn: "Aproximar",
    zoomOut: "Afastar",
    attribution: "Mostrar ou ocultar créditos",
    loading: "Carregando o mapa…",
    error: "Não foi possível carregar o mapa. Verifique sua conexão e recarregue a página.",
    layers: "Camadas",
    latest: "Avistamentos recentes",
    latestHint: (count) => `${count} registros mais recentes`,
    legend: "A cor indica a idade, do mais recente ao mais antigo",
    seasonal: "Deslocamento sazonal (observado)",
    seasonalHint: "Centro mensal dos avistamentos, não uma rota",
  },
};
