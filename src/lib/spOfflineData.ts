import type { ComputedRoute, PlaceResult, RouteStep } from '../types/navigation';
import { bearingDegrees, haversineMeters } from './voiceEngine';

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

interface RoadNode {
  id: string;
  lat: number;
  lng: number;
}

interface RoadEdgeSpec {
  from: string;
  to: string;
  street: string;
}

const SP_ROAD_NODES: RoadNode[] = [
  // Eixo Paulista / Consolação / Rebouças
  { id: 'paulista_consolacao', lat: -23.5559, lng: -46.6621 },
  { id: 'paulista_masp', lat: -23.5614, lng: -46.6559 },
  { id: 'paulista_paraiso', lat: -23.5707, lng: -46.6448 },
  { id: 'consolacao_centro', lat: -23.5478, lng: -46.6476 },
  { id: 'reboucas_brasil', lat: -23.5653, lng: -46.6749 },
  { id: 'reboucas_pinheiros', lat: -23.5719, lng: -46.6939 },
  // Centro / Norte / Leste
  { id: 'se_centro', lat: -23.5503, lng: -46.6342 },
  { id: 'luz', lat: -23.535, lng: -46.6352 },
  { id: 'tiete_cruzeiro', lat: -23.5162, lng: -46.6251 },
  { id: 'santana_norte', lat: -23.5017, lng: -46.6258 },
  { id: 'tiete_anhembi', lat: -23.5186, lng: -46.6445 },
  { id: 'tiete_barra_funda', lat: -23.5222, lng: -46.6675 },
  { id: 'tiete_lapa', lat: -23.5136, lng: -46.7018 },
  { id: 'cblol_marginal_oeste', lat: -23.5239, lng: -46.7405 },
  { id: 'tiete_vila_maria', lat: -23.521, lng: -46.5882 },
  { id: 'dutra_penha', lat: -23.5078, lng: -46.5446 },
  { id: 'gru_aeroporto', lat: -23.4356, lng: -46.4731 },
  { id: 'radial_bras', lat: -23.5468, lng: -46.6152 },
  { id: 'radial_tatuape', lat: -23.5403, lng: -46.5764 },
  { id: 'radial_itaquera', lat: -23.5425, lng: -46.4755 },
  { id: 'mooca_salim', lat: -23.5612, lng: -46.5758 },
  { id: 'estado_ipiranga', lat: -23.579, lng: -46.6122 },
  // Eixo 23 de Maio / Rubem Berta / Washington Luís / Sul
  { id: 'vinte3_liberdade', lat: -23.5605, lng: -46.6401 },
  { id: 'vinte3_paraiso', lat: -23.5735, lng: -46.6435 },
  { id: 'vinte3_ibirapuera', lat: -23.5872, lng: -46.6525 },
  { id: 'rubem_berta_moema', lat: -23.6035, lng: -46.6559 },
  { id: 'congonhas_wl', lat: -23.6261, lng: -46.6564 },
  { id: 'jabaquara_sul', lat: -23.6462, lng: -46.6411 },
  { id: 'interlagos_wl', lat: -23.6795, lng: -46.6835 },
  { id: 'interlagos_autodromo', lat: -23.7036, lng: -46.6997 },
  // Eixo Faria Lima / Berrini / Marginal Pinheiros / Morumbi
  { id: 'pinheiros_marg', lat: -23.5469, lng: -46.7236 },
  { id: 'pinheiros_butanta', lat: -23.5681, lng: -46.7024 },
  { id: 'faria_lima_norte', lat: -23.5674, lng: -46.6939 },
  { id: 'faria_lima_jk', lat: -23.5882, lng: -46.6819 },
  { id: 'jk_marginal', lat: -23.5914, lng: -46.6897 },
  { id: 'bandeirantes_ibirapuera', lat: -23.6062, lng: -46.6662 },
  { id: 'bandeirantes_marginal', lat: -23.6088, lng: -46.6982 },
  { id: 'berrini_morumbi', lat: -23.6228, lng: -46.6991 },
  { id: 'morumbi_einstein', lat: -23.5997, lng: -46.7156 },
  { id: 'santo_amaro_largo13', lat: -23.6525, lng: -46.7097 },
  { id: 'osasco_centro', lat: -23.5325, lng: -46.7917 },
  { id: 'abc_santo_andre', lat: -23.6639, lng: -46.5383 },
  { id: 'abc_sao_bernardo', lat: -23.6944, lng: -46.565 },
  // Rodovias & Cidades do Estado de São Paulo
  { id: 'sp_jundiai', lat: -23.1864, lng: -46.8842 },
  { id: 'sp_campinas', lat: -22.9056, lng: -47.0608 },
  { id: 'sp_viracopos', lat: -23.0075, lng: -47.1344 },
  { id: 'sp_piracicaba', lat: -22.7253, lng: -47.6492 },
  { id: 'sp_sao_carlos', lat: -22.0175, lng: -47.8908 },
  { id: 'sp_ribeirao', lat: -21.1775, lng: -47.8103 },
  { id: 'sp_franca', lat: -20.5386, lng: -47.4008 },
  { id: 'sp_sjrp', lat: -20.8197, lng: -49.3794 },
  { id: 'sp_bauru', lat: -22.3147, lng: -49.0606 },
  { id: 'sp_marilia', lat: -22.2139, lng: -49.9458 },
  { id: 'sp_aracatuba', lat: -21.2089, lng: -50.4328 },
  { id: 'sp_prudente', lat: -22.1256, lng: -51.3889 },
  { id: 'sp_sorocaba', lat: -23.5017, lng: -47.4581 },
  { id: 'sp_santos', lat: -23.9679, lng: -46.3322 },
  { id: 'sp_praia_grande', lat: -24.0058, lng: -46.4028 },
  { id: 'sp_sjc', lat: -23.1994, lng: -45.8869 },
  { id: 'sp_campos_jordao', lat: -22.7186, lng: -45.5667 },
  { id: 'sp_aparecida', lat: -22.8503, lng: -45.2336 },
  { id: 'sp_ubatuba', lat: -23.4339, lng: -45.0711 },
];

const SP_ROAD_EDGES: RoadEdgeSpec[] = [
  // Paulista & Consolação & Rebouças
  { from: 'paulista_consolacao', to: 'paulista_masp', street: 'Av. Paulista' },
  { from: 'paulista_masp', to: 'paulista_paraiso', street: 'Av. Paulista' },
  { from: 'paulista_consolacao', to: 'consolacao_centro', street: 'R. da Consolação' },
  { from: 'paulista_consolacao', to: 'reboucas_brasil', street: 'Av. Rebouças' },
  { from: 'reboucas_brasil', to: 'reboucas_pinheiros', street: 'Av. Rebouças' },
  { from: 'reboucas_pinheiros', to: 'faria_lima_norte', street: 'Av. Brig. Faria Lima' },
  { from: 'paulista_paraiso', to: 'vinte3_paraiso', street: 'Viaduto Paraíso' },
  { from: 'paulista_masp', to: 'vinte3_ibirapuera', street: 'Av. Brig. Luís Antônio' },
  // Centro, Luz, Marginal Tietê
  { from: 'consolacao_centro', to: 'se_centro', street: 'Av. Ipiranga / Viaduto do Chá' },
  { from: 'se_centro', to: 'vinte3_liberdade', street: 'Av. da Liberdade' },
  { from: 'se_centro', to: 'luz', street: 'Av. Tiradentes' },
  { from: 'luz', to: 'tiete_cruzeiro', street: 'Av. Cruzeiro do Sul' },
  { from: 'tiete_cruzeiro', to: 'santana_norte', street: 'Av. Cruzeiro do Sul' },
  { from: 'tiete_cruzeiro', to: 'tiete_anhembi', street: 'Marginal Tietê' },
  { from: 'tiete_anhembi', to: 'tiete_barra_funda', street: 'Marginal Tietê' },
  { from: 'tiete_barra_funda', to: 'tiete_lapa', street: 'Marginal Tietê' },
  { from: 'tiete_lapa', to: 'cblol_marginal_oeste', street: 'Marginal Tietê' },
  { from: 'cblol_marginal_oeste', to: 'osasco_centro', street: 'Av. dos Autonomistas' },
  { from: 'cblol_marginal_oeste', to: 'pinheiros_marg', street: 'Marginal Pinheiros' },
  { from: 'tiete_barra_funda', to: 'consolacao_centro', street: 'Av. São João / Elevado' },
  // Tietê Leste & GRU
  { from: 'tiete_cruzeiro', to: 'tiete_vila_maria', street: 'Marginal Tietê' },
  { from: 'tiete_vila_maria', to: 'dutra_penha', street: 'Rod. Presidente Dutra / Marginal' },
  { from: 'dutra_penha', to: 'gru_aeroporto', street: 'Rod. Hélio Smidt (GRU)' },
  // Zona Leste
  { from: 'se_centro', to: 'radial_bras', street: 'Radial Leste' },
  { from: 'radial_bras', to: 'radial_tatuape', street: 'Radial Leste' },
  { from: 'radial_tatuape', to: 'radial_itaquera', street: 'Radial Leste' },
  { from: 'tiete_vila_maria', to: 'radial_tatuape', street: 'Av. Salim Farah Maluf' },
  { from: 'radial_tatuape', to: 'mooca_salim', street: 'Av. Salim Farah Maluf' },
  { from: 'mooca_salim', to: 'estado_ipiranga', street: 'Av. das Juntas Provisórias' },
  { from: 'radial_bras', to: 'estado_ipiranga', street: 'Av. do Estado' },
  // Eixo 23 de Maio / Sul / ABC
  { from: 'vinte3_liberdade', to: 'vinte3_paraiso', street: 'Av. 23 de Maio' },
  { from: 'vinte3_paraiso', to: 'vinte3_ibirapuera', street: 'Av. 23 de Maio' },
  { from: 'vinte3_ibirapuera', to: 'rubem_berta_moema', street: 'Av. Rubem Berta' },
  { from: 'rubem_berta_moema', to: 'congonhas_wl', street: 'Av. Washington Luís' },
  { from: 'congonhas_wl', to: 'jabaquara_sul', street: 'Av. Eng. Armando de Arruda Pereira' },
  { from: 'congonhas_wl', to: 'interlagos_wl', street: 'Av. Washington Luís / Interlagos' },
  { from: 'interlagos_wl', to: 'interlagos_autodromo', street: 'Av. Sen. Teotônio Vilela' },
  { from: 'estado_ipiranga', to: 'abc_santo_andre', street: 'Av. dos Estados' },
  { from: 'abc_santo_andre', to: 'abc_sao_bernardo', street: 'Av. Pereira Barreto' },
  { from: 'jabaquara_sul', to: 'abc_sao_bernardo', street: 'Rod. dos Imigrantes / Anchieta' },
  // Faria Lima, Berrini, Bandeirantes, Marginal Pinheiros
  { from: 'pinheiros_marg', to: 'pinheiros_butanta', street: 'Marginal Pinheiros' },
  { from: 'pinheiros_butanta', to: 'reboucas_pinheiros', street: 'Av. Eusébio Matoso' },
  { from: 'pinheiros_butanta', to: 'jk_marginal', street: 'Marginal Pinheiros' },
  { from: 'faria_lima_norte', to: 'faria_lima_jk', street: 'Av. Brig. Faria Lima' },
  { from: 'faria_lima_jk', to: 'jk_marginal', street: 'Av. Pres. Juscelino Kubitschek' },
  { from: 'faria_lima_jk', to: 'vinte3_ibirapuera', street: 'Av. República do Líbano / JK' },
  { from: 'jk_marginal', to: 'bandeirantes_marginal', street: 'Marginal Pinheiros' },
  { from: 'jk_marginal', to: 'morumbi_einstein', street: 'Av. Giovanni Gronchi / Morumbi' },
  { from: 'morumbi_einstein', to: 'berrini_morumbi', street: 'Ponte do Morumbi' },
  { from: 'bandeirantes_marginal', to: 'berrini_morumbi', street: 'Av. Eng. Luís Carlos Berrini' },
  { from: 'bandeirantes_marginal', to: 'bandeirantes_ibirapuera', street: 'Av. dos Bandeirantes' },
  { from: 'bandeirantes_ibirapuera', to: 'rubem_berta_moema', street: 'Av. dos Bandeirantes' },
  { from: 'bandeirantes_ibirapuera', to: 'congonhas_wl', street: 'Av. Ibirapuera' },
  { from: 'berrini_morumbi', to: 'santo_amaro_largo13', street: 'Marginal Pinheiros / Santo Amaro' },
  { from: 'santo_amaro_largo13', to: 'interlagos_wl', street: 'Av. Atlântica / Socorro' },
  { from: 'santo_amaro_largo13', to: 'congonhas_wl', street: 'Av. Adolfo Pinheiro / Washington Luís' },
  // Rede Rodoviária do Estado de São Paulo
  { from: 'tiete_lapa', to: 'sp_jundiai', street: 'Rod. dos Bandeirantes / Anhanguera' },
  { from: 'sp_jundiai', to: 'sp_campinas', street: 'Rod. Anhanguera (SP-330)' },
  { from: 'sp_campinas', to: 'sp_viracopos', street: 'Rod. Santos Dumont (SP-075)' },
  { from: 'sp_campinas', to: 'sp_piracicaba', street: 'Rod. Luiz de Queiroz (SP-304)' },
  { from: 'sp_campinas', to: 'sp_sao_carlos', street: 'Rod. Anhanguera / Washington Luís (SP-310)' },
  { from: 'sp_sao_carlos', to: 'sp_ribeirao', street: 'Rod. Antônio Machado Sant’Anna (SP-255)' },
  { from: 'sp_campinas', to: 'sp_ribeirao', street: 'Rod. Anhanguera (SP-330)' },
  { from: 'sp_ribeirao', to: 'sp_franca', street: 'Rod. Cândido Portinari (SP-334)' },
  { from: 'sp_sao_carlos', to: 'sp_sjrp', street: 'Rod. Washington Luís (SP-310)' },
  { from: 'sp_sao_carlos', to: 'sp_bauru', street: 'Rod. Comandante João Ribeiro de Barros (SP-225)' },
  { from: 'sp_piracicaba', to: 'sp_bauru', street: 'Rod. Marechal Rondon (SP-300)' },
  { from: 'osasco_centro', to: 'sp_sorocaba', street: 'Rod. Castello Branco (SP-280)' },
  { from: 'sp_sorocaba', to: 'sp_viracopos', street: 'Rod. do Açúcar / Santos Dumont' },
  { from: 'sp_sorocaba', to: 'sp_bauru', street: 'Rod. Castello Branco / Marechal Rondon' },
  { from: 'sp_bauru', to: 'sp_marilia', street: 'Rod. Comandante João Ribeiro de Barros (SP-294)' },
  { from: 'sp_bauru', to: 'sp_aracatuba', street: 'Rod. Marechal Rondon (SP-300)' },
  { from: 'sp_aracatuba', to: 'sp_sjrp', street: 'Rod. Feliciano Sales Cunha (SP-310)' },
  { from: 'sp_marilia', to: 'sp_prudente', street: 'Rod. Assis Chateaubriand / Raposo Tavares' },
  { from: 'abc_sao_bernardo', to: 'sp_santos', street: 'Rod. dos Imigrantes / Anchieta (SP-160)' },
  { from: 'sp_santos', to: 'sp_praia_grande', street: 'Via Expressa Sul / Imigrantes' },
  { from: 'gru_aeroporto', to: 'sp_sjc', street: 'Rod. Presidente Dutra / Ayrton Senna (SP-070)' },
  { from: 'sp_campinas', to: 'sp_sjc', street: 'Rod. Dom Pedro I (SP-065)' },
  { from: 'sp_sjc', to: 'sp_campos_jordao', street: 'Rod. Floriano Rodrigues Pinheiro (SP-123)' },
  { from: 'sp_sjc', to: 'sp_aparecida', street: 'Rod. Presidente Dutra (BR-116)' },
  { from: 'sp_sjc', to: 'sp_ubatuba', street: 'Rod. dos Tamoios (SP-099)' },
];

const NODE_MAP = new Map<string, RoadNode>(SP_ROAD_NODES.map((n) => [n.id, n]));

const ADJACENCY = new Map<string, Array<{ to: string; weight: number; street: string }>>();
for (const node of SP_ROAD_NODES) {
  ADJACENCY.set(node.id, []);
}
for (const edge of SP_ROAD_EDGES) {
  const a = NODE_MAP.get(edge.from);
  const b = NODE_MAP.get(edge.to);
  if (!a || !b) continue;
  const dist = haversineMeters(a.lat, a.lng, b.lat, b.lng);
  ADJACENCY.get(edge.from)?.push({ to: edge.to, weight: dist, street: edge.street });
  ADJACENCY.get(edge.to)?.push({ to: edge.from, weight: dist, street: edge.street });
}

export function isInsideSaoPauloMetro(lat: number, lng: number): boolean {
  return lat >= -25.35 && lat <= -19.75 && lng >= -53.15 && lng <= -44.15;
}

export function getSaoPauloVectorPolylines(): Array<[number, number][]> {
  const lines: Array<[number, number][]> = [];
  for (const edge of SP_ROAD_EDGES) {
    const a = NODE_MAP.get(edge.from);
    const b = NODE_MAP.get(edge.to);
    if (a && b) {
      lines.push([
        [a.lat, a.lng],
        [b.lat, b.lng],
      ]);
    }
  }
  return lines;
}

function findNearestRoadNode(lat: number, lng: number): RoadNode {
  let best = SP_ROAD_NODES[0];
  let bestDist = Infinity;
  for (const node of SP_ROAD_NODES) {
    const d = haversineMeters(lat, lng, node.lat, node.lng);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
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

  const startNode = findNearestRoadNode(origin.lat, origin.lng);
  const endNode = findNearestRoadNode(destination.lat, destination.lng);

  // Dijkstra shortest path across São Paulo arterial graph
  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; street: string }>();
  const unvisited = new Set<string>(SP_ROAD_NODES.map((n) => n.id));

  for (const node of SP_ROAD_NODES) {
    dist.set(node.id, Infinity);
  }
  dist.set(startNode.id, 0);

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
    if (!currentId || smallest === Infinity || currentId === endNode.id) break;
    unvisited.delete(currentId);

    for (const neighbor of ADJACENCY.get(currentId) || []) {
      if (!unvisited.has(neighbor.to)) continue;
      const alt = smallest + neighbor.weight;
      if (alt < (dist.get(neighbor.to) ?? Infinity)) {
        dist.set(neighbor.to, alt);
        prev.set(neighbor.to, { nodeId: currentId, street: neighbor.street });
      }
    }
  }

  const pathNodes: Array<{ node: RoadNode; viaStreet: string }> = [];
  let cursor = endNode.id;
  while (cursor !== startNode.id) {
    const step = prev.get(cursor);
    const node = NODE_MAP.get(cursor);
    if (!step || !node) break;
    pathNodes.unshift({ node, viaStreet: step.street });
    cursor = step.nodeId;
  }
  pathNodes.unshift({
    node: startNode,
    viaStreet: pathNodes[0]?.viaStreet || 'Via de Acesso Local',
  });

  // Assemble full coordinate polyline from origin -> road graph -> destination
  const rawPoints: Array<{ lat: number; lng: number; street: string }> = [
    { lat: origin.lat, lng: origin.lng, street: 'Saída Local' },
  ];
  for (const item of pathNodes) {
    const last = rawPoints[rawPoints.length - 1];
    if (haversineMeters(last.lat, last.lng, item.node.lat, item.node.lng) > 60) {
      rawPoints.push({ lat: item.node.lat, lng: item.node.lng, street: item.viaStreet });
    }
  }
  const lastRaw = rawPoints[rawPoints.length - 1];
  if (haversineMeters(lastRaw.lat, lastRaw.lng, destination.lat, destination.lng) > 60) {
    rawPoints.push({
      lat: destination.lat,
      lng: destination.lng,
      street: destination.address.split(',')[0] || destination.name,
    });
  }

  if (rawPoints.length < 2) {
    return null;
  }

  // Subdivide segments for smooth vehicle animation & map polyline
  const geometry: Array<[number, number]> = [];
  let totalDist = 0;
  for (let i = 0; i < rawPoints.length - 1; i++) {
    const a = rawPoints[i];
    const b = rawPoints[i + 1];
    const segDist = haversineMeters(a.lat, a.lng, b.lat, b.lng);
    totalDist += segDist;
    const subs = Math.max(4, Math.min(20, Math.round(segDist / 180)));
    for (let s = 0; s < subs; s++) {
      const t = s / subs;
      geometry.push([a.lat + (b.lat - a.lat) * t, a.lng + (b.lng - a.lng) * t]);
    }
  }
  const destPt = rawPoints[rawPoints.length - 1];
  geometry.push([destPt.lat, destPt.lng]);

  const avgSpeedMps = 10.5; // ~38 km/h São Paulo urban average
  const steps: RouteStep[] = [];

  for (let i = 0; i < rawPoints.length - 1; i++) {
    const curr = rawPoints[i];
    const next = rawPoints[i + 1];
    const segDist = Math.max(40, Math.round(haversineMeters(curr.lat, curr.lng, next.lat, next.lng)));
    const streetLabel = next.street || 'Via Principal';

    if (i === 0) {
      steps.push({
        id: `sp-step-${i}`,
        instruction: `Siga em direção à ${streetLabel}`,
        maneuverKey: 'depart',
        streetName: streetLabel,
        distanceMeters: segDist,
        durationSeconds: Math.round(segDist / avgSpeedMps),
        lat: curr.lat,
        lng: curr.lng,
      });
    } else {
      const prevPt = rawPoints[i - 1];
      const b1 = bearingDegrees(prevPt.lat, prevPt.lng, curr.lat, curr.lng);
      const b2 = bearingDegrees(curr.lat, curr.lng, next.lat, next.lng);
      const diff = ((b2 - b1 + 540) % 360) - 180;

      let maneuverKey = 'straight';
      let verb = `Siga pela ${streetLabel}`;
      if (diff > 28) {
        maneuverKey = 'turn-right';
        verb = `Vire à direita na ${streetLabel}`;
      } else if (diff < -28) {
        maneuverKey = 'turn-left';
        verb = `Vire à esquerda na ${streetLabel}`;
      } else if (curr.street !== next.street) {
        verb = `Continue pela ${streetLabel}`;
      }

      steps.push({
        id: `sp-step-${i}`,
        instruction: verb,
        maneuverKey,
        streetName: streetLabel,
        distanceMeters: segDist,
        durationSeconds: Math.round(segDist / avgSpeedMps),
        lat: curr.lat,
        lng: curr.lng,
      });
    }
  }

  steps.push({
    id: `sp-step-arrive`,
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
    id: `route-sp-offline-${destination.id}-${Math.round(origin.lat * 100)}`,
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
