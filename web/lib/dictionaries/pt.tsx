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
    themes: { light: "Claro", dark: "Escuro", system: "Automático" },
  },
  lede: {
    brazil: "Baleias-jubarte no litoral brasileiro",
    "south-atlantic": "Baleias-jubarte entre o litoral brasileiro e a área de alimentação da Geórgia do Sul",
    world: "Baleias-jubarte nos lugares de reprodução do mundo",
  },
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
    note: (since, south, southRecords): ReactNode => (
      <>
        A linha laranja tracejada liga onde ficam os avistamentos de cada região desde {since} (a posição mediana), de
        sul a norte, na ordem em que a temporada atinge o pico em cada uma. Trechos mais apagados e finos se apoiam em
        menos registros: o sul ({south}) tem só {southRecords}. Ela mostra o{" "}
        <strong>deslocamento observado dos avistamentos</strong>, calculado a partir de registros dispersos,{" "}
        <strong>não de baleias rastreadas</strong>, e não é uma previsão de rota. Ilhas oceânicas, como Fernando
        de Noronha, ficam fora da linha.
      </>
    ),
  },
  chart: {
    title: "Onde ficam os avistamentos de cada mês, de norte a sul",
    month: (month, centre, north, south, records) =>
      `${month}: centro em ${centre}, os 80% centrais entre ${north} e ${south}, ${records} registros`,
    caption:
      "Barras: os 80% centrais dos avistamentos de cada mês (percentis 10 a 90 da latitude). Pontos: centro mensal de todos os avistamentos. Números: registros por mês; barras mais apagadas se apoiam em menos registros.",
  },
  calendar: {
    title: "Calendário por região",
    note: "Aqui cada região tem sua própria linha, e a temporada aparece como uma onda que sobe para o norte: SC-RS e RJ-SP têm pico em julho, Abrolhos e SE-BA em agosto, e AL-RN, a mais ao norte, em setembro.",
    region: "Região",
    records: (count) => `${count} registros`,
    cell: (region, month, share, records) => `${region}, ${month}: ${share} dos registros da região (${records})`,
    legend: "Parcela dos registros de cada região",
    caption: (south, records) =>
      `Cada linha usa a escala da própria região: compare os meses dentro de uma linha, não as linhas entre si. O sul (${south}) tem só ${records} registros, então sua linha oscila mais; os dois picos, julho e outubro, combinam com baleias subindo para o norte e voltando para o sul, mas os avistamentos também refletem onde as pessoas observam, não só onde as baleias estão.`,
    yearTitle: "O ano em dois lugares",
    feedingGround: "Área de alimentação",
    cycle:
      "Cada linha usa a própria escala. As jubartes se alimentam em torno das ilhas Geórgia do Sul e Sandwich do Sul no verão austral, de outubro a março, e se reúnem no litoral brasileiro no inverno, de junho a outubro, para acasalar e ter filhotes. A linha da área de alimentação conta todos os avistamentos de jubarte ali, não só os de baleias também vistas no litoral brasileiro.",
  },
  connections: {
    title: "Conexões",
    sub: "O mesmo indivíduo fotografado no litoral brasileiro e na área de alimentação das ilhas Geórgia do Sul e Sandwich do Sul",
    count: "Conexões",
    offBrazil: "Indivíduos no litoral brasileiro",
    feedingGround: "Indivíduos na área de alimentação",
    individualsNote: "Indivíduos fotoidentificados em cada lugar, todas as temporadas.",
    note: (
      <>
        Cada linha liga os dois avistamentos mais próximos no tempo de um indivíduo.{" "}
        <strong>As duas pontas são confirmadas; o caminho entre elas é desconhecido.</strong> Só contam
        correspondências exatas de fotoidentificação, e a maioria das baleias é fotografada em só um dos dois lugares. Uma
        conexão aparece quando um dos seus dois avistamentos cai no Período, então uma ponta pode ficar fora dele.
      </>
    ),
  },
  world: {
    title: "A Temporada em Oito Áreas de Reprodução",
    sub: (since) => `Parcela de cada mês nos avistamentos de jubarte desde ${since}`,
    grounds: {
      brazil: "Brasil",
      gabon: "Golfo da Guiné / Gabão",
      madagascar: "Madagascar / Moçambique",
      "west-australia": "Austrália Ocidental",
      "east-australia": "Austrália Oriental",
      "colombia-ecuador": "Colômbia / Equador",
      hawaii: "Havaí",
      caribbean: "Caribe",
    },
    ground: "Área de reprodução",
    sightings: (count) => `${count} avistamentos`,
    cell: (ground, month, share, sightings) => `${ground}, ${month}: ${share} dos seus avistamentos (${sightings})`,
    legend: "Parcela dos avistamentos de cada área de reprodução",
    hemisphere: (
      <>
        <strong>Havaí e Caribe, as duas últimas linhas, ficam no hemisfério norte</strong>: lá o inverno vai de janeiro
        a abril, então o pico deles acontece quando as seis áreas do sul estão calmas (junho a outubro), e vice-versa.
        Cada linha usa sua própria escala.
      </>
    ),
    note: "As contagens são avistamentos do GBIF por mês dentro de um retângulo em volta de cada área de reprodução, então também refletem onde as pessoas procuram, não só onde as baleias estão.",
  },
  tracks: {
    title: "Rastreamentos por satélite",
    sub: "Outras populações: da Península Antártica ao Pacífico, à Austrália e à Oceania",
    count: "Baleias marcadas",
    years: "Anos",
    note: (
      <>
        Cada linha é o rastreamento por satélite de uma baleia marcada, uma posição por dia.{" "}
        <strong>Essas baleias são de outras populações, não as vistas no litoral brasileiro.</strong> Rastreamentos
        de baleias marcadas no litoral brasileiro existem, mas não estão abertos ao público.
      </>
    ),
  },
  credits: {
    sightings: (gbif, license): ReactNode => (
      <>
        Avistamentos: dados de ocorrência do {gbif}, {license}.
      </>
    ),
    records: (contributors) => `Registros de ${contributors}.`,
    connections: (happywhale, gbif, license): ReactNode => (
      <>
        Conexões: fotoidentificação do {happywhale} via {gbif}, {license}.
      </>
    ),
    breeding: (gbif): ReactNode => (
      <>
        Áreas de reprodução: contagens mensais de avistamentos do {gbif}, cada uma sob a licença de quem publicou
        (CC0, CC BY 4.0 ou CC BY-NC 4.0).
      </>
    ),
    tracks: (raatd, license): ReactNode => (
      <>
        Rastreamentos: {raatd}, {license}. Ropert-Coudert Y et al. (2024). The Retrospective Analysis of Antarctic
        Tracking (Standardised) Data from the Scientific Committee on Antarctic Research. Versão 1.5. SCAR - AntOBIS.
      </>
    ),
    andOthers: "e outros",
    map: (openFreeMap, openMapTiles, osm): ReactNode => (
      <>
        Mapa: {openFreeMap}, {openMapTiles}, dados {osm}.
      </>
    ),
    osm: "© colaboradores do OpenStreetMap",
    generated: (date) => `Dados gerados em ${date}.`,
  },
  filters: {
    title: "Filtros",
    area: "Área",
    areas: { brazil: "Brasil", "south-atlantic": "Atlântico Sul", world: "Mundo" },
    period: "Período",
    from: "De",
    to: "Até",
    periodHint: "Filtra os avistamentos, as conexões e o calendário por região",
    notFiltered: "Todas as temporadas: não segue o período",
    periodError: "Não foi possível carregar os avistamentos deste período; aparecem os mais recentes.",
    onlyIn: { brazil: "Só na área Brasil", "south-atlantic": "Só na área Atlântico Sul", world: "Só na área Mundo" },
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
    seasonalHint: "Centros regionais na ordem dos picos, não uma rota",
    seasonalLegend: "Cor e espessura: registros por trecho",
    fewerRecords: "Menos registros",
    moreRecords: "Mais registros",
    connections: "Conexões (fotoidentificação)",
    connectionsHint: (count) => `${count} indivíduos vistos nos dois lugares`,
    connectionsLegend: "Pontas confirmadas, caminho entre elas desconhecido",
    individual: (id) => `Indivíduo ${id}`,
    offBrazil: (date, place) => `Litoral brasileiro: ${date}, ${place}`,
    inFeedingGround: (date) => `Área de alimentação: ${date}`,
    tracks: "Rastreamentos por satélite",
    tracksHint: (count, years) => `${count} baleias marcadas, ${years}`,
    tracksLegend: "Outras populações, não as baleias vistas no litoral brasileiro",
    tracksError: "Não foi possível carregar os rastreamentos. Recarregue para tentar de novo.",
    trackYears: (years) => `Rastreamento por satélite, ${years}`,
  },
};
