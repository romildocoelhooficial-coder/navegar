import type { ComputedRoute, PlaceResult, RouteStep } from '../types/navigation';
import { bearingDegrees, haversineMeters } from './voiceEngine';
import { SP_EMBEDDED_ROAD_EDGES } from './spRoadGeometries';

export const SEED_OFFLINE_PLACES: PlaceResult[] = [
  // São Paulo — Marcos, Avenidas e Parques Principais
  {
    id: 'seed-sp-paulista',
    name: 'Avenida Paulista, 1578 (MASP)',
    address: 'Bela Vista, São Paulo - SP',
    lat: -23.561414,
    lng: -46.655881,
    category: 'ponto turístico',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-ibirapuera',
    name: 'Parque Ibirapuera',
    address: 'Av. Pedro Álvares Cabral, Vila Mariana, São Paulo - SP',
    lat: -23.587416,
    lng: -46.657634,
    category: 'parque',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-cgh',
    name: 'Aeroporto de Congonhas (CGH)',
    address: 'Av. Washington Luís, Vila Congonhas, São Paulo - SP',
    lat: -23.626111,
    lng: -46.656389,
    category: 'aeroporto',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-gru',
    name: 'Aeroporto Internacional de Guarulhos (GRU)',
    address: 'Rod. Hélio Smidt, Guarulhos - SP',
    lat: -23.435556,
    lng: -46.473056,
    category: 'aeroporto',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-se',
    name: 'Praça da Sé (Marco Zero)',
    address: 'Sé, Centro Histórico, São Paulo - SP',
    lat: -23.550309,
    lng: -46.634201,
    category: 'centro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-mercado-municipal',
    name: 'Mercado Municipal de São Paulo',
    address: 'R. da Cantareira, 306, Centro, São Paulo - SP',
    lat: -23.541781,
    lng: -46.629524,
    category: 'gastronomia',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-liberdade',
    name: 'Bairro da Liberdade',
    address: 'Praça da Liberdade, São Paulo - SP',
    lat: -23.55532,
    lng: -46.63567,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-luz',
    name: 'Estação da Luz / Pinacoteca',
    address: 'Praça da Luz, Bom Retiro, São Paulo - SP',
    lat: -23.53492,
    lng: -46.63529,
    category: 'transporte',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-tiete-rodoviaria',
    name: 'Terminal Rodoviário do Tietê',
    address: 'Av. Cruzeiro do Sul, 1800, Santana, São Paulo - SP',
    lat: -23.516245,
    lng: -46.625114,
    category: 'transporte',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-barra-funda',
    name: 'Terminal Barra Funda',
    address: 'Av. Auro Soares de Moura Andrade, 664, Barra Funda, São Paulo - SP',
    lat: -23.52551,
    lng: -46.66739,
    category: 'transporte',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-jabaquara',
    name: 'Terminal Jabaquara',
    address: 'R. dos Jequitibás, Jabaquara, São Paulo - SP',
    lat: -23.64621,
    lng: -46.64112,
    category: 'transporte',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-faria-lima',
    name: 'Av. Brigadeiro Faria Lima (Itaim / Pinheiros)',
    address: 'Av. Brigadeiro Faria Lima, 3477, Itaim Bibi, São Paulo - SP',
    lat: -23.58611,
    lng: -46.68222,
    category: 'avenida',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-berrini',
    name: 'Av. Eng. Luís Carlos Berrini',
    address: 'Av. Eng. Luís Carlos Berrini, Brooklin, São Paulo - SP',
    lat: -23.60642,
    lng: -46.69611,
    category: 'avenida',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-vila-olimpia',
    name: 'Vila Olímpia',
    address: 'R. Olimpíadas, Vila Olímpia, São Paulo - SP',
    lat: -23.59556,
    lng: -46.68667,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-pinheiros',
    name: 'Largo de Pinheiros',
    address: 'Pinheiros, Zona Oeste, São Paulo - SP',
    lat: -23.56667,
    lng: -46.69528,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-vila-madalena',
    name: 'Vila Madalena (Beco do Batman)',
    address: 'R. Gonçalo Afonso, Vila Madalena, São Paulo - SP',
    lat: -23.55675,
    lng: -46.68652,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-moema',
    name: 'Moema (Av. Ibirapuera)',
    address: 'Moema, Zona Sul, São Paulo - SP',
    lat: -23.60389,
    lng: -46.66278,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-vila-mariana',
    name: 'Vila Mariana (Metrô Ana Rosa)',
    address: 'R. Domingos de Morais, Vila Mariana, São Paulo - SP',
    lat: -23.58194,
    lng: -46.63861,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-tatuape',
    name: 'Tatuapé (Shopping Metrô Tatuapé)',
    address: 'R. Domingos Agostim, Tatuapé, Zona Leste, São Paulo - SP',
    lat: -23.54032,
    lng: -46.57641,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-mooca',
    name: 'Mooca (Av. Paes de Barros)',
    address: 'Av. Paes de Barros, Mooca, São Paulo - SP',
    lat: -23.56083,
    lng: -46.5975,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-santana',
    name: 'Santana (Av. Voluntários da Pátria)',
    address: 'Santana, Zona Norte, São Paulo - SP',
    lat: -23.50167,
    lng: -46.62583,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-lapa',
    name: 'Lapa (Rua Doze de Outubro)',
    address: 'Lapa, Zona Oeste, São Paulo - SP',
    lat: -23.52194,
    lng: -46.70167,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-santo-amaro',
    name: 'Largo Treze / Santo Amaro',
    address: 'Santo Amaro, Zona Sul, São Paulo - SP',
    lat: -23.6525,
    lng: -46.70972,
    category: 'bairro',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-oscar-freire',
    name: 'Rua Oscar Freire (Jardins)',
    address: 'Cerqueira César, Jardins, São Paulo - SP',
    lat: -23.56212,
    lng: -46.66911,
    category: 'comércio',
    source: 'Base Offline SP',
  },
  // Hospitais de São Paulo
  {
    id: 'seed-sp-einstein',
    name: 'Hospital Israelita Albert Einstein',
    address: 'Av. Albert Einstein, 627, Morumbi, São Paulo - SP',
    lat: -23.599722,
    lng: -46.715556,
    category: 'hospital',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-hc',
    name: 'Hospital das Clínicas (FMUSP)',
    address: 'Av. Dr. Enéas Carvalho de Aguiar, 255, Cerqueira César, São Paulo - SP',
    lat: -23.55794,
    lng: -46.66996,
    category: 'hospital',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-sirio',
    name: 'Hospital Sírio-Libanês',
    address: 'R. Dona Adma Jafet, 91, Bela Vista, São Paulo - SP',
    lat: -23.55683,
    lng: -46.65491,
    category: 'hospital',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-sao-luiz-itaim',
    name: 'Hospital São Luiz Itaim',
    address: 'R. Dr. Alceu de Campos Rodrigues, 95, Vila Nova Conceição, São Paulo - SP',
    lat: -23.59122,
    lng: -46.67432,
    category: 'hospital',
    source: 'Base Offline SP',
  },
  // Parques, Estádios e Centros de Convenções SP
  {
    id: 'seed-sp-villa-lobos',
    name: 'Parque Villa-Lobos',
    address: 'Av. Prof. Fonseca Rodrigues, 2001, Alto de Pinheiros, São Paulo - SP',
    lat: -23.54694,
    lng: -46.72361,
    category: 'parque',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-allianz',
    name: 'Allianz Parque',
    address: 'Av. Francisco Matarazzo, 1705, Água Branca, São Paulo - SP',
    lat: -23.5275,
    lng: -46.67861,
    category: 'estádio',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-morumbis',
    name: 'Estádio do Morumbis',
    address: 'Praça Roberto Gomes Pedrosa, 1, Morumbi, São Paulo - SP',
    lat: -23.60008,
    lng: -46.72009,
    category: 'estádio',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-neo-quimica',
    name: 'Neo Química Arena (Itaquera)',
    address: 'Av. Miguel Ignácio Curi, 111, Itaquera, São Paulo - SP',
    lat: -23.54531,
    lng: -46.47425,
    category: 'estádio',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-interlagos',
    name: 'Autódromo de Interlagos',
    address: 'Av. Sen. Teotônio Vilela, 261, Interlagos, São Paulo - SP',
    lat: -23.70361,
    lng: -46.69972,
    category: 'lazer',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-anhembi',
    name: 'Distrito Anhembi',
    address: 'Av. Olavo Fontoura, 1209, Santana, São Paulo - SP',
    lat: -23.51528,
    lng: -46.64389,
    category: 'eventos',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-usp',
    name: 'USP — Cidade Universitária',
    address: 'Av. Prof. Luciano Gualberto, Butantã, São Paulo - SP',
    lat: -23.56139,
    lng: -46.73083,
    category: 'universidade',
    source: 'Base Offline SP',
  },
  // Shoppings, Eletropostos e Postos em São Paulo
  {
    id: 'seed-sp-ev-jk',
    name: 'Eletroposto Shopping JK Iguatemi',
    address: 'Av. Pres. Juscelino Kubitschek, 2041, Itaim Bibi, São Paulo - SP',
    lat: -23.591389,
    lng: -46.689722,
    category: 'carregador elétrico',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-ev-eldorado',
    name: 'Shopping Eldorado / Eletroposto',
    address: 'Av. Rebouças, 3970, Pinheiros, São Paulo - SP',
    lat: -23.57242,
    lng: -46.69567,
    category: 'carregador elétrico',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-shopping-ibirapuera',
    name: 'Shopping Ibirapuera',
    address: 'Av. Ibirapuera, 3103, Moema, São Paulo - SP',
    lat: -23.60972,
    lng: -46.66694,
    category: 'shopping',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-shopping-morumbi',
    name: 'Morumbi Shopping / Eletroposto',
    address: 'Av. Roque Petroni Júnior, 1089, Vila Gertrudes, São Paulo - SP',
    lat: -23.62306,
    lng: -46.69889,
    category: 'carregador elétrico',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-shopping-center-norte',
    name: 'Shopping Center Norte',
    address: 'Trav. Casalbuono, 120, Vila Guilherme, São Paulo - SP',
    lat: -23.51639,
    lng: -46.61778,
    category: 'shopping',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-shopping-analia',
    name: 'Shopping Anália Franco',
    address: 'Av. Regente Feijó, 1739, Jardim Anália Franco, São Paulo - SP',
    lat: -23.56083,
    lng: -46.56194,
    category: 'shopping',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-posto-marginal',
    name: 'Posto Shell Pinheiros (Marginal)',
    address: 'Av. das Nações Unidas, Pinheiros, São Paulo - SP',
    lat: -23.56812,
    lng: -46.70241,
    category: 'posto de gasolina',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-posto-paulista',
    name: 'Posto Ipiranga Consolação / Paulista',
    address: 'Av. da Consolação, 2380, Consolação, São Paulo - SP',
    lat: -23.55622,
    lng: -46.66151,
    category: 'posto de gasolina',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-posto-23maio',
    name: 'Posto BR Av. 23 de Maio',
    address: 'Av. 23 de Maio, Paraíso, São Paulo - SP',
    lat: -23.5742,
    lng: -46.6435,
    category: 'posto de gasolina',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-rest-mercadao',
    name: 'Restaurante Hocca Bar (Centro)',
    address: 'R. da Cantareira, 306, Centro, São Paulo - SP',
    lat: -23.54185,
    lng: -46.6295,
    category: 'restaurante',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-rest-jardins',
    name: 'Restaurantes Jardins (Al. Lorena)',
    address: 'Alameda Lorena, Jardim Paulista, São Paulo - SP',
    lat: -23.5664,
    lng: -46.6652,
    category: 'restaurante',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-estac-paulista',
    name: 'Estacionamento Paulista / Conjunto Nacional',
    address: 'Av. Paulista, 2073, Cerqueira César, São Paulo - SP',
    lat: -23.55861,
    lng: -46.65944,
    category: 'estacionamento',
    source: 'Base Offline SP',
  },
  // Grande São Paulo & ABC
  {
    id: 'seed-sp-osasco',
    name: 'Centro de Osasco',
    address: 'Av. dos Autonomistas, Osasco - SP',
    lat: -23.53248,
    lng: -46.79167,
    category: 'cidade',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-alphaville',
    name: 'Alphaville Centro Comercial',
    address: 'Al. Rio Negro, Barueri - SP',
    lat: -23.4945,
    lng: -46.8495,
    category: 'cidade',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-santo-andre',
    name: 'Centro de Santo André',
    address: 'Av. Portugal, Santo André - SP',
    lat: -23.66389,
    lng: -46.53833,
    category: 'cidade',
    source: 'Base Offline SP',
  },
  {
    id: 'seed-sp-sao-bernardo',
    name: 'Centro de São Bernardo do Campo',
    address: 'R. Marechal Deodoro, São Bernardo do Campo - SP',
    lat: -23.69444,
    lng: -46.565,
    category: 'cidade',
    source: 'Base Offline SP',
  },
  // Interior & Litoral do Estado de São Paulo
  {
    id: 'seed-sp-campinas',
    name: 'Campinas — Centro',
    address: 'Av. Francisco Glicério, Campinas - SP',
    lat: -22.90556,
    lng: -47.06083,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-viracopos',
    name: 'Aeroporto Internacional de Viracopos (VCP)',
    address: 'Rod. Santos Dumont, km 66, Campinas - SP',
    lat: -23.0075,
    lng: -47.13444,
    category: 'aeroporto',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-santos',
    name: 'Santos — Orla da Praia / Gonzaga',
    address: 'Av. Presidente Wilson, Gonzaga, Santos - SP',
    lat: -23.96788,
    lng: -46.33222,
    category: 'praia',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-guaruja',
    name: 'Guarujá — Praia da Enseada',
    address: 'Av. Dom Pedro I, Enseada, Guarujá - SP',
    lat: -23.98917,
    lng: -46.22444,
    category: 'praia',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-praia-grande',
    name: 'Praia Grande — Boqueirão',
    address: 'Av. Pres. Costa e Silva, Praia Grande - SP',
    lat: -24.00583,
    lng: -46.40278,
    category: 'praia',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-ubatuba',
    name: 'Ubatuba — Litoral Norte',
    address: 'Av. Iperoig, Centro, Ubatuba - SP',
    lat: -23.43389,
    lng: -45.07111,
    category: 'praia',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-sjc',
    name: 'São José dos Campos — Centro',
    address: 'Av. São João, São José dos Campos - SP',
    lat: -23.19944,
    lng: -45.88694,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-campos-jordao',
    name: 'Campos do Jordão — Capivari',
    address: 'Vila Capivari, Campos do Jordão - SP',
    lat: -22.71861,
    lng: -45.56667,
    category: 'turismo',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-aparecida',
    name: 'Santuário Nacional de Aparecida',
    address: 'Av. Dr. Júlio Prestes, Aparecida - SP',
    lat: -22.85028,
    lng: -45.23361,
    category: 'turismo',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-sorocaba',
    name: 'Sorocaba — Centro / Campolim',
    address: 'Av. Antônio Carlos Comitre, Sorocaba - SP',
    lat: -23.50167,
    lng: -47.45806,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-jundiai',
    name: 'Jundiaí — Centro',
    address: 'Av. Jundiaí, Anhangabaú, Jundiaí - SP',
    lat: -23.18639,
    lng: -46.88417,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-piracicaba',
    name: 'Piracicaba — Centro',
    address: 'Av. Independência, Piracicaba - SP',
    lat: -22.72528,
    lng: -47.64917,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-ribeirao-preto',
    name: 'Ribeirão Preto — Centro / RibeirãoShopping',
    address: 'Av. Cel. Fernando Ferreira Leite, Ribeirão Preto - SP',
    lat: -21.1775,
    lng: -47.81028,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-sao-carlos',
    name: 'São Carlos — Centro / USP',
    address: 'Av. São Carlos, São Carlos - SP',
    lat: -22.0175,
    lng: -47.89083,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-bauru',
    name: 'Bauru — Centro',
    address: 'Av. Rodrigues Alves, Bauru - SP',
    lat: -22.31472,
    lng: -49.06056,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-sjrp',
    name: 'São José do Rio Preto — Centro',
    address: 'Av. Bady Bassitt, São José do Rio Preto - SP',
    lat: -20.81972,
    lng: -49.37944,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-presidente-prudente',
    name: 'Presidente Prudente — Centro',
    address: 'Av. Manoel Goulart, Presidente Prudente - SP',
    lat: -22.12556,
    lng: -51.38889,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-marilia',
    name: 'Marília — Centro',
    address: 'Av. Sampaio Vidal, Marília - SP',
    lat: -22.21389,
    lng: -49.94583,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-aracatuba',
    name: 'Araçatuba — Centro',
    address: 'Av. Brasília, Araçatuba - SP',
    lat: -21.20889,
    lng: -50.43278,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  {
    id: 'seed-sp-franca',
    name: 'Franca — Centro',
    address: 'Av. Presidente Vargas, Franca - SP',
    lat: -20.53861,
    lng: -47.40083,
    category: 'cidade',
    source: 'Base Offline Estado SP',
  },
  // Outras Capitais Brasileiras
  {
    id: 'seed-rj-copacabana',
    name: 'Praia de Copacabana',
    address: 'Av. Atlântica, Copacabana, Rio de Janeiro - RJ',
    lat: -22.971177,
    lng: -43.182543,
    category: 'praia',
    source: 'Base Offline',
  },
  {
    id: 'seed-rj-sdu',
    name: 'Aeroporto Santos Dumont (SDU)',
    address: 'Praça Sen. Salgado Filho, Centro, Rio de Janeiro - RJ',
    lat: -22.910461,
    lng: -43.163133,
    category: 'aeroporto',
    source: 'Base Offline',
  },
  {
    id: 'seed-df-esplanada',
    name: 'Esplanada dos Ministérios',
    address: 'Zona Cívico-Administrativa, Brasília - DF',
    lat: -15.797515,
    lng: -47.875267,
    category: 'centro',
    source: 'Base Offline',
  },
  {
    id: 'seed-pr-barigui',
    name: 'Parque Barigui',
    address: 'Av. Cândido Hartmann, Bigorrilho, Curitiba - PR',
    lat: -25.42654,
    lng: -49.30852,
    category: 'parque',
    source: 'Base Offline',
  },
  {
    id: 'seed-mg-savassi',
    name: 'Praça da Savassi',
    address: 'Savassi, Belo Horizonte - MG',
    lat: -19.938333,
    lng: -43.934722,
    category: 'centro',
    source: 'Base Offline',
  },
];

interface GraphEdge {
  to: string;
  weight: number;
  street: string;
  path: Array<[number, number]>;
}

interface RoadSnap {
  edgeIndex: number;
  segIndex: number;
  point: [number, number];
  distFromTarget: number;
  street: string;
}

function polylineLengthMeters(pts: Array<[number, number]>): number {
  let sum = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    sum += haversineMeters(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  }
  return sum;
}

const ALL_NODE_IDS = Array.from(
  new Set(SP_EMBEDDED_ROAD_EDGES.flatMap((e) => [e.from, e.to]))
);

const BASE_ADJACENCY = new Map<string, GraphEdge[]>();
for (const id of ALL_NODE_IDS) {
  BASE_ADJACENCY.set(id, []);
}

for (const edge of SP_EMBEDDED_ROAD_EDGES) {
  const fwdPath = edge.path;
  if (fwdPath.length < 2) continue;
  const dist = edge.distanceMeters > 0 ? edge.distanceMeters : polylineLengthMeters(fwdPath);
  const revPath = [...fwdPath].reverse();
  BASE_ADJACENCY.get(edge.from)?.push({
    to: edge.to,
    weight: dist,
    street: edge.street,
    path: fwdPath,
  });
  BASE_ADJACENCY.get(edge.to)?.push({
    to: edge.from,
    weight: dist,
    street: edge.street,
    path: revPath,
  });
}

export function isInsideSaoPauloMetro(lat: number, lng: number): boolean {
  return lat >= -25.35 && lat <= -19.75 && lng >= -53.15 && lng <= -44.15;
}

export function getSaoPauloVectorPolylines(): Array<[number, number][]> {
  return SP_EMBEDDED_ROAD_EDGES.map((e) => e.path).filter((p) => p.length >= 2);
}

function projectOntoSegment(
  pLat: number,
  pLng: number,
  a: [number, number],
  b: [number, number]
): { point: [number, number]; dist: number } {
  const cosLat = Math.cos((pLat * Math.PI) / 180);
  const ax = a[1] * cosLat;
  const ay = a[0];
  const bx = b[1] * cosLat;
  const by = b[0];
  const px = pLng * cosLat;
  const py = pLat;
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  const projLat = ay + t * dy;
  const projLng = (ax + t * dx) / (cosLat || 1);
  return {
    point: [projLat, projLng],
    dist: haversineMeters(pLat, pLng, projLat, projLng),
  };
}

function findClosestRoadSnap(lat: number, lng: number): RoadSnap {
  let best: RoadSnap = {
    edgeIndex: 0,
    segIndex: 0,
    point: SP_EMBEDDED_ROAD_EDGES[0].path[0],
    distFromTarget: Infinity,
    street: SP_EMBEDDED_ROAD_EDGES[0].street,
  };

  for (let ei = 0; ei < SP_EMBEDDED_ROAD_EDGES.length; ei++) {
    const path = SP_EMBEDDED_ROAD_EDGES[ei].path;
    for (let si = 0; si < path.length - 1; si++) {
      const proj = projectOntoSegment(lat, lng, path[si], path[si + 1]);
      if (proj.dist < best.distFromTarget) {
        best = {
          edgeIndex: ei,
          segIndex: si,
          point: proj.point,
          distFromTarget: proj.dist,
          street: SP_EMBEDDED_ROAD_EDGES[ei].street,
        };
      }
    }
  }
  return best;
}

function dedupePush(
  target: Array<{ lat: number; lng: number; street: string; isTurnHint?: boolean }>,
  lat: number,
  lng: number,
  street: string,
  isTurnHint = false
) {
  const last = target[target.length - 1];
  if (last && haversineMeters(last.lat, last.lng, lat, lng) < 18) {
    return;
  }
  target.push({ lat, lng, street, isTurnHint });
}

function appendStreetAccessLeg(
  target: Array<{ lat: number; lng: number; street: string; isTurnHint?: boolean }>,
  from: [number, number],
  to: [number, number],
  streetLabel: string
) {
  const dist = haversineMeters(from[0], from[1], to[0], to[1]);
  dedupePush(target, from[0], from[1], streetLabel, true);
  // For local street approach > 95m, follow orthogonal street-grid corner instead of an airplane diagonal
  if (dist > 95) {
    const dLat = Math.abs(to[0] - from[0]);
    const dLng = Math.abs(to[1] - from[1]);
    if (dLat > 0.00045 && dLng > 0.00045) {
      const corner: [number, number] =
        dLat >= dLng ? [to[0], from[1]] : [from[0], to[1]];
      dedupePush(target, corner[0], corner[1], streetLabel, true);
    }
  }
  dedupePush(target, to[0], to[1], streetLabel, true);
}

export function buildSaoPauloGraphRoute(
  origin: { lat: number; lng: number; label: string },
  destination: PlaceResult
): ComputedRoute | null {
  if (
    !isInsideSaoPauloMetro(origin.lat, origin.lng) ||
    !isInsideSaoPauloMetro(destination.lat, destination.lng)
  ) {
    return null;
  }

  const origSnap = findClosestRoadSnap(origin.lat, origin.lng);
  const destSnap = findClosestRoadSnap(destination.lat, destination.lng);

  // Build temporary virtual adjacency connecting __orig__ and __dest__ directly onto the closest road edges
  const tempAdj = new Map<string, GraphEdge[]>();
  for (const [k, list] of BASE_ADJACENCY.entries()) {
    tempAdj.set(k, [...list]);
  }
  tempAdj.set('__orig__', []);
  tempAdj.set('__dest__', []);

  const addSnapConnections = (virtualId: string, snap: RoadSnap, asSource: boolean) => {
    const edge = SP_EMBEDDED_ROAD_EDGES[snap.edgeIndex];
    const pathToFrom: Array<[number, number]> = [
      snap.point,
      ...edge.path.slice(0, snap.segIndex + 1).reverse(),
    ];
    const pathToTo: Array<[number, number]> = [
      snap.point,
      ...edge.path.slice(snap.segIndex + 1),
    ];

    const wFrom = polylineLengthMeters(pathToFrom);
    const wTo = polylineLengthMeters(pathToTo);

    if (asSource) {
      tempAdj.get(virtualId)?.push({ to: edge.from, weight: wFrom, street: edge.street, path: pathToFrom });
      tempAdj.get(virtualId)?.push({ to: edge.to, weight: wTo, street: edge.street, path: pathToTo });
    } else {
      tempAdj.get(edge.from)?.push({
        to: virtualId,
        weight: wFrom,
        street: edge.street,
        path: [...pathToFrom].reverse(),
      });
      tempAdj.get(edge.to)?.push({
        to: virtualId,
        weight: wTo,
        street: edge.street,
        path: [...pathToTo].reverse(),
      });
    }
  };

  addSnapConnections('__orig__', origSnap, true);
  addSnapConnections('__dest__', destSnap, false);

  // Direct link if origin and destination snap onto the same road edge
  if (origSnap.edgeIndex === destSnap.edgeIndex) {
    const edge = SP_EMBEDDED_ROAD_EDGES[origSnap.edgeIndex];
    let directSlice: Array<[number, number]>;
    if (origSnap.segIndex < destSnap.segIndex) {
      directSlice = [
        origSnap.point,
        ...edge.path.slice(origSnap.segIndex + 1, destSnap.segIndex + 1),
        destSnap.point,
      ];
    } else if (origSnap.segIndex > destSnap.segIndex) {
      directSlice = [
        origSnap.point,
        ...edge.path.slice(destSnap.segIndex + 1, origSnap.segIndex + 1).reverse(),
        destSnap.point,
      ];
    } else {
      directSlice = [origSnap.point, destSnap.point];
    }
    tempAdj.get('__orig__')?.push({
      to: '__dest__',
      weight: polylineLengthMeters(directSlice),
      street: edge.street,
      path: directSlice,
    });
  }

  // Dijkstra shortest path across snapped São Paulo curved road graph
  const allNodes = Array.from(tempAdj.keys());
  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: GraphEdge }>();
  const unvisited = new Set<string>(allNodes);

  for (const id of allNodes) {
    dist.set(id, Infinity);
  }
  dist.set('__orig__', 0);

  while (unvisited.size > 0) {
    let currentId: string | null = null;
    let smallest = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < smallest) {
        smallest = d;
        currentId = id;
      }
    }
    if (!currentId || smallest === Infinity || currentId === '__dest__') break;
    unvisited.delete(currentId);

    for (const neighbor of tempAdj.get(currentId) || []) {
      if (!unvisited.has(neighbor.to)) continue;
      const alt = smallest + neighbor.weight;
      if (alt < (dist.get(neighbor.to) ?? Infinity)) {
        dist.set(neighbor.to, alt);
        prev.set(neighbor.to, { nodeId: currentId, edge: neighbor });
      }
    }
  }

  const chosenEdges: GraphEdge[] = [];
  let cursor = '__dest__';
  while (cursor !== '__orig__') {
    const step = prev.get(cursor);
    if (!step) break;
    chosenEdges.unshift(step.edge);
    cursor = step.nodeId;
  }

  if (chosenEdges.length === 0) {
    return null;
  }

  const assembled: Array<{ lat: number; lng: number; street: string; isTurnHint?: boolean }> = [];

  // 1. Local terrestrial street access from origin onto snapped road corridor
  appendStreetAccessLeg(
    assembled,
    [origin.lat, origin.lng],
    origSnap.point,
    `Acesso à ${origSnap.street}`
  );

  // 2. Real curved road geometry edge by edge
  for (const edge of chosenEdges) {
    for (let i = 0; i < edge.path.length; i++) {
      const pt = edge.path[i];
      dedupePush(assembled, pt[0], pt[1], edge.street, i === 0 || i === edge.path.length - 1);
    }
  }

  // 3. Final terrestrial street access from snapped road corridor to destination
  const destStreet = destination.address.split(',')[0] || destination.name;
  appendStreetAccessLeg(
    assembled,
    destSnap.point,
    [destination.lat, destination.lng],
    destStreet
  );

  if (assembled.length < 2) {
    return null;
  }

  // Subdivide smoothly along road vertices for continuous vehicle animation
  const geometry: Array<[number, number]> = [];
  let totalDist = 0;
  for (let i = 0; i < assembled.length - 1; i++) {
    const a = assembled[i];
    const b = assembled[i + 1];
    const segDist = haversineMeters(a.lat, a.lng, b.lat, b.lng);
    totalDist += segDist;
    const subs = Math.max(1, Math.min(14, Math.round(segDist / 120)));
    for (let s = 0; s < subs; s++) {
      const t = s / subs;
      geometry.push([a.lat + (b.lat - a.lat) * t, a.lng + (b.lng - a.lng) * t]);
    }
  }
  const endPt = assembled[assembled.length - 1];
  geometry.push([endPt.lat, endPt.lng]);

  // Extract meaningful road maneuvers (street transitions & significant turns)
  const avgSpeedMps = 11.2;
  const steps: RouteStep[] = [];
  let accumDist = 0;
  let stepAnchor = assembled[0];

  for (let i = 0; i < assembled.length - 1; i++) {
    const curr = assembled[i];
    const next = assembled[i + 1];
    accumDist += haversineMeters(curr.lat, curr.lng, next.lat, next.lng);

    const isFirst = steps.length === 0;
    const streetChanged = i > 0 && curr.street !== next.street;
    const sharpTurn =
      i > 0 &&
      i < assembled.length - 1 &&
      Math.abs(
        ((bearingDegrees(curr.lat, curr.lng, next.lat, next.lng) -
          bearingDegrees(assembled[i - 1].lat, assembled[i - 1].lng, curr.lat, curr.lng) +
          540) %
          360) -
          180
      ) > 38;

    if (isFirst || ((streetChanged || sharpTurn) && accumDist > 120)) {
      const streetLabel = next.street || 'Via Principal';
      if (isFirst) {
        steps.push({
          id: `sp-step-${steps.length}`,
          instruction: `Siga pela ${streetLabel}`,
          maneuverKey: 'depart',
          streetName: streetLabel,
          distanceMeters: Math.max(40, Math.round(accumDist)),
          durationSeconds: Math.round(Math.max(40, accumDist) / avgSpeedMps),
          lat: stepAnchor.lat,
          lng: stepAnchor.lng,
        });
      } else {
        const b1 = bearingDegrees(stepAnchor.lat, stepAnchor.lng, curr.lat, curr.lng);
        const b2 = bearingDegrees(curr.lat, curr.lng, next.lat, next.lng);
        const diff = ((b2 - b1 + 540) % 360) - 180;
        let maneuverKey = 'straight';
        let verb = `Continue pela ${streetLabel}`;
        if (diff > 28) {
          maneuverKey = 'turn-right';
          verb = `Vire à direita na ${streetLabel}`;
        } else if (diff < -28) {
          maneuverKey = 'turn-left';
          verb = `Vire à esquerda na ${streetLabel}`;
        }
        steps.push({
          id: `sp-step-${steps.length}`,
          instruction: verb,
          maneuverKey,
          streetName: streetLabel,
          distanceMeters: Math.max(40, Math.round(accumDist)),
          durationSeconds: Math.round(Math.max(40, accumDist) / avgSpeedMps),
          lat: curr.lat,
          lng: curr.lng,
        });
      }
      accumDist = 0;
      stepAnchor = curr;
    }
  }

  steps.push({
    id: 'sp-step-arrive',
    instruction: `Você chegou ao destino: ${destination.name}`,
    maneuverKey: 'arrive',
    streetName: destination.name,
    distanceMeters: 0,
    durationSeconds: 0,
    lat: destination.lat,
    lng: destination.lng,
  });

  const safeDist = Math.max(200, Math.round(totalDist));
  return {
    id: `route-sp-road-${destination.id}-${Math.round(origin.lat * 100)}`,
    origin,
    destination,
    distanceMeters: safeDist,
    durationSeconds: Math.max(60, Math.round(safeDist / avgSpeedMps)),
    geometry,
    steps,
    isOfflineGenerated: true,
    cachedAt: Date.now(),
  };
}

