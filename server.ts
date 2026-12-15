import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';
const ADMIN_CONFIG_PATH = path.resolve(process.cwd(), '.velocenav-admin.json');

type AIProviderId = 'gemini' | 'grok' | 'deepseek' | 'claude' | 'openai' | 'local-offline';
type MapProviderId = 'carto' | 'osm' | 'satellite' | 'terrain' | 'offline-vector';
type RoutingEngineId = 'osrm' | 'offline-corridor';

interface AdminConfig {
  aiProvider: AIProviderId;
  aiModel: string;
  autoFallbackToGemini: boolean;
  enableMapsGrounding: boolean;
  mapProvider: MapProviderId;
  routingEngine: RoutingEngineId;
  defaultZoom: number;
}

const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  aiProvider: 'gemini',
  aiModel: 'gemini-4-hydrogen',
  autoFallbackToGemini: true,
  enableMapsGrounding: true,
  mapProvider: 'carto',
  routingEngine: 'osrm',
  defaultZoom: 15,
};

function loadAdminConfig(): AdminConfig {
  try {
    if (fs.existsSync(ADMIN_CONFIG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(ADMIN_CONFIG_PATH, 'utf-8')) as Partial<AdminConfig>;
      return { ...DEFAULT_ADMIN_CONFIG, ...raw };
    }
  } catch {
    // Ignore read error
  }
  return { ...DEFAULT_ADMIN_CONFIG };
}

function saveAdminConfig(cfg: AdminConfig): void {
  try {
    fs.writeFileSync(ADMIN_CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf-8');
  } catch {
    // Ignore FS persistence error in read-only environments
  }
}

let currentAdminConfig: AdminConfig = loadAdminConfig();

function getProviderCatalog() {
  const aiProviders = [
    {
      id: 'gemini' as AIProviderId,
      name: 'Google Gemini',
      vendor: 'Google',
      description: 'Integração nativa com Google Maps Grounding e comandos de voz em português.',
      models: ['gemini-4-hydrogen', 'gemini-4-neon'],
      supportsMapsGrounding: true,
      configured: !!process.env.GEMINI_API_KEY,
    },
    {
      id: 'grok' as AIProviderId,
      name: 'Grok (xAI)',
      vendor: 'xAI',
      description: 'Interpretação rápida de comandos e busca assistida via API xAI (XAI_API_KEY).',
      models: ['grok-3', 'grok-3-mini', 'grok-2'],
      supportsMapsGrounding: false,
      configured: !!process.env.XAI_API_KEY,
    },
    {
      id: 'deepseek' as AIProviderId,
      name: 'DeepSeek',
      vendor: 'DeepSeek',
      description: 'Roteamento semântico de intenções e sugestões de destino (DEEPSEEK_API_KEY).',
      models: ['deepseek-chat', 'deepseek-reasoner'],
      supportsMapsGrounding: false,
      configured: !!process.env.DEEPSEEK_API_KEY,
    },
    {
      id: 'claude' as AIProviderId,
      name: 'Claude (Anthropic)',
      vendor: 'Anthropic',
      description: 'Compreensão natural de trajetos complexos em português (ANTHROPIC_API_KEY).',
      models: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022'],
      supportsMapsGrounding: false,
      configured: !!process.env.ANTHROPIC_API_KEY,
    },
    {
      id: 'openai' as AIProviderId,
      name: 'OpenAI GPT',
      vendor: 'OpenAI',
      description: 'Classificação de voz e assistente de navegação (OPENAI_API_KEY).',
      models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
      supportsMapsGrounding: false,
      configured: !!process.env.OPENAI_API_KEY,
    },
    {
      id: 'local-offline' as AIProviderId,
      name: 'Motor Local (Sem IA Externa)',
      vendor: 'VeloceNav',
      description: 'Usa apenas geocodificação local/OSM e parser determinístico de voz PT-BR.',
      models: ['pt-br-deterministico'],
      supportsMapsGrounding: false,
      configured: true,
    },
  ];

  const mapProviders = [
    {
      id: 'carto' as MapProviderId,
      name: 'CartoDB Automotivo',
      description: 'Visual limpo estilo cockpit Tesla (Dark Matter / Voyager) com cache offline.',
      supportsOfflineCache: true,
    },
    {
      id: 'osm' as MapProviderId,
      name: 'OpenStreetMap Clássico',
      description: 'Ruas detalhadas, comércios, bairros e numeração completa da comunidade OSM.',
      supportsOfflineCache: true,
    },
    {
      id: 'satellite' as MapProviderId,
      name: 'Satélite (Esri World Imagery)',
      description: 'Imagens aéreas de alta resolução para rodovias, áreas rurais e estacionamentos.',
      supportsOfflineCache: true,
    },
    {
      id: 'terrain' as MapProviderId,
      name: 'Topográfico / Relevo',
      description: 'Curvas de nível, altitudes e estradas de serra via OpenTopoMap.',
      supportsOfflineCache: true,
    },
    {
      id: 'offline-vector' as MapProviderId,
      name: 'Vetor Offline Puro',
      description: 'Grade vetorial automotiva sem consumo de rede móvel.',
      supportsOfflineCache: true,
    },
  ];

  return { aiProviders, mapProviders };
}

function classifyApiError(error: unknown): { status: number; isQuota: boolean; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      isQuota: true,
      message:
        'Cota da API Gemini excedida (429). Para ampliar o limite, selecione uma chave com faturamento habilitado em Settings > Secrets ou alterne o provedor no painel Admin.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      isQuota: false,
      message: 'Chave da API inválida ou sem permissão. Verifique a chave em Settings > Secrets.',
    };
  }
  return {
    status: 500,
    isQuota: false,
    message: raw || 'Erro ao consultar dados de mapas.',
  };
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY não configurada no ambiente do servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function callExternalChatProvider(
  provider: AIProviderId,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  if (provider === 'claude') {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error('ANTHROPIC_API_KEY não configurada nas variáveis do servidor (Settings > Secrets).');
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`Claude API (${res.status}): ${errTxt.slice(0, 180)}`);
    }
    const data = (await res.json()) as { content?: Array<{ text?: string }> };
    return data.content?.[0]?.text || '';
  }

  const endpointMap: Record<string, { url: string; key: string | undefined; envName: string }> = {
    grok: {
      url: 'https://api.x.ai/v1/chat/completions',
      key: process.env.XAI_API_KEY,
      envName: 'XAI_API_KEY',
    },
    deepseek: {
      url: 'https://api.deepseek.com/chat/completions',
      key: process.env.DEEPSEEK_API_KEY,
      envName: 'DEEPSEEK_API_KEY',
    },
    openai: {
      url: 'https://api.openai.com/v1/chat/completions',
      key: process.env.OPENAI_API_KEY,
      envName: 'OPENAI_API_KEY',
    },
  };

  const cfg = endpointMap[provider];
  if (!cfg) throw new Error(`Provedor ${provider} não suportado.`);
  if (!cfg.key) {
    throw new Error(`${cfg.envName} não configurada nas variáveis do servidor (Settings > Secrets).`);
  }

  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.key}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`${provider.toUpperCase()} API (${res.status}): ${errTxt.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content || '';
}

interface NominatimItem {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  address?: Record<string, string>;
}

async function geocodeNominatim(query: string, lat?: number, lng?: number, limit = 5): Promise<NominatimItem[]> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    limit: String(limit),
    q: query,
    'accept-language': 'pt-BR,pt;q=0.9,en;q=0.5',
  });

  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    const delta = 0.45;
    params.set('viewbox', `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`);
  }

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    headers: {
      'User-Agent': 'VeloceNav-PWA/1.0 (https://velocenav.local)',
      Accept: 'application/json',
    },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as NominatimItem[];
  return Array.isArray(data) ? data : [];
}

function formatPortugueseManeuver(step: {
  name?: string;
  distance?: number;
  maneuver?: {
    type?: string;
    modifier?: string;
    exit?: number;
  };
}): { instruction: string; maneuverKey: string } {
  const type = step.maneuver?.type || 'continue';
  const mod = step.maneuver?.modifier || '';
  const road = step.name && step.name.trim().length > 0 ? step.name.trim() : '';
  const onRoad = road ? ` na ${road}` : '';
  const ontoRoad = road ? ` para ${road}` : '';

  const modMap: Record<string, string> = {
    left: 'à esquerda',
    'sharp left': 'acentuada à esquerda',
    'slight left': 'levemente à esquerda',
    right: 'à direita',
    'sharp right': 'acentuada à direita',
    'slight right': 'levemente à direita',
    straight: 'em frente',
    uturn: 'retorno',
  };
  const modPt = modMap[mod] || '';

  if (type === 'depart') {
    return {
      instruction: road ? `Siga pela ${road}` : 'Inicie o trajeto em frente',
      maneuverKey: 'depart',
    };
  }
  if (type === 'arrive') {
    return {
      instruction: 'Você chegou ao seu destino',
      maneuverKey: 'arrive',
    };
  }
  if (type === 'roundabout' || type === 'rotary') {
    const exitNum = step.maneuver?.exit ? `${step.maneuver.exit}ª saída` : 'próxima saída';
    return {
      instruction: `Na rotatória, pegue a ${exitNum}${ontoRoad}`,
      maneuverKey: 'roundabout',
    };
  }
  if (type === 'merge') {
    return {
      instruction: `Entre na via${modPt ? ` ${modPt}` : ''}${ontoRoad}`,
      maneuverKey: mod.includes('left') ? 'turn-left' : 'turn-right',
    };
  }
  if (type === 'on ramp' || type === 'off ramp' || type === 'fork') {
    const dir = mod.includes('left') ? 'à esquerda' : 'à direita';
    return {
      instruction: `Mantenha-se ${dir}${ontoRoad}`,
      maneuverKey: mod.includes('left') ? 'slight-left' : 'slight-right',
    };
  }
  if (mod === 'uturn') {
    return {
      instruction: `Faça o retorno${onRoad}`,
      maneuverKey: 'uturn',
    };
  }
  if (type === 'turn' || type === 'end of road' || type === 'new name') {
    if (mod === 'straight' || !modPt) {
      return {
        instruction: road ? `Continue em frente pela ${road}` : 'Continue em frente',
        maneuverKey: 'straight',
      };
    }
    return {
      instruction: `Vire ${modPt}${onRoad}`,
      maneuverKey: mod.includes('left')
        ? mod.includes('slight')
          ? 'slight-left'
          : 'turn-left'
        : mod.includes('slight')
          ? 'slight-right'
          : 'turn-right',
    };
  }

  return {
    instruction: modPt ? `Siga ${modPt}${onRoad}` : road ? `Continue pela ${road}` : 'Siga em frente',
    maneuverKey: mod.includes('left') ? 'slight-left' : mod.includes('right') ? 'slight-right' : 'straight',
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  // Admin configuration endpoints (provider switching, model selection, map provider & routing)
  app.get('/api/admin/config', (_req, res) => {
    const catalog = getProviderCatalog();
    res.json({
      config: currentAdminConfig,
      ...catalog,
    });
  });

  app.post('/api/admin/config', (req, res) => {
    const body = (req.body || {}) as Partial<AdminConfig>;
    const validAI: AIProviderId[] = ['gemini', 'grok', 'deepseek', 'claude', 'openai', 'local-offline'];
    const validMap: MapProviderId[] = ['carto', 'osm', 'satellite', 'terrain', 'offline-vector'];
    const validRouting: RoutingEngineId[] = ['osrm', 'offline-corridor'];

    const next: AdminConfig = { ...currentAdminConfig };
    if (body.aiProvider && validAI.includes(body.aiProvider)) {
      next.aiProvider = body.aiProvider;
    }
    if (typeof body.aiModel === 'string' && body.aiModel.trim().length > 0) {
      next.aiModel = body.aiModel.trim().slice(0, 64);
    }
    if (typeof body.autoFallbackToGemini === 'boolean') {
      next.autoFallbackToGemini = body.autoFallbackToGemini;
    }
    if (typeof body.enableMapsGrounding === 'boolean') {
      next.enableMapsGrounding = body.enableMapsGrounding;
    }
    if (body.mapProvider && validMap.includes(body.mapProvider)) {
      next.mapProvider = body.mapProvider;
    }
    if (body.routingEngine && validRouting.includes(body.routingEngine)) {
      next.routingEngine = body.routingEngine;
    }
    if (typeof body.defaultZoom === 'number' && Number.isFinite(body.defaultZoom)) {
      next.defaultZoom = Math.max(11, Math.min(18, Math.round(body.defaultZoom)));
    }

    currentAdminConfig = next;
    saveAdminConfig(currentAdminConfig);

    res.json({
      config: currentAdminConfig,
      ...getProviderCatalog(),
    });
  });

  // Search with active AI provider (Gemini Maps Grounding by default + multi-provider migration support)
  app.post('/api/search', async (req, res) => {
    try {
      const { query, lat, lng, aiProvider: reqProvider, aiModel: reqModel } = req.body as {
        query?: string;
        lat?: number;
        lng?: number;
        aiProvider?: AIProviderId;
        aiModel?: string;
      };

      if (!query || !query.trim()) {
        res.status(400).json({ error: 'Informe um termo de pesquisa válido.' });
        return;
      }

      const cleanQuery = query.trim();
      const activeProvider = reqProvider || currentAdminConfig.aiProvider;
      const activeModel = reqModel || currentAdminConfig.aiModel;
      const hasCoords =
        typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng);

      let summary = '';
      let providerUsed: string = activeProvider;
      const groundingLinks: Array<{
        title: string;
        uri: string;
        placeId?: string;
        reviewSnippets: string[];
      }> = [];

      const runGeminiSearch = async (modelName = 'gemini-4-hydrogen') => {
        const ai = getGeminiClient();
        const mapsResponse = await ai.models.generateContent({
          model: modelName.startsWith('gemini') ? modelName : 'gemini-4-hydrogen',
          contents: `Você é um assistente de navegação automotiva em português do Brasil. O motorista pesquisou: "${cleanQuery}". Liste os melhores resultados reais de lugares, endereços ou pontos de interesse correspondentes, com endereço resumido e destaque útil para quem está dirigindo.`,
          config: {
            tools: [{ googleMaps: {} }],
            ...(hasCoords
              ? {
                  toolConfig: {
                    retrievalConfig: {
                      latLng: {
                        latitude: lat,
                        longitude: lng,
                      },
                    },
                  },
                }
              : {}),
          },
        });

        summary = mapsResponse.text || '';
        const groundingChunksRaw = mapsResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        for (const chunk of groundingChunksRaw) {
          const mapsData = (chunk as {
            maps?: {
              uri?: string;
              title?: string;
              placeId?: string;
              placeAnswerSources?: { reviewSnippets?: Array<{ content?: string }> };
            };
          }).maps;
          if (mapsData?.uri) {
            const snippets = (mapsData.placeAnswerSources?.reviewSnippets || [])
              .map((s) => s.content || '')
              .filter(Boolean)
              .slice(0, 2);
            groundingLinks.push({
              title: mapsData.title || cleanQuery,
              uri: mapsData.uri,
              placeId: mapsData.placeId,
              reviewSnippets: snippets,
            });
          }
        }
      };

      const nominatimDirectPromise = geocodeNominatim(cleanQuery, lat, lng, 5).catch(() => []);
      let aiWarning: string | undefined;
      let quotaExceeded = false;

      try {
        if (activeProvider === 'gemini') {
          await runGeminiSearch(activeModel);
        } else if (activeProvider === 'local-offline') {
          summary = 'Resultados obtidos via motor local OSM.';
          providerUsed = 'local-offline';
        } else {
          try {
            const coordHint = hasCoords ? ` Coordenadas próximas: ${lat?.toFixed(4)}, ${lng?.toFixed(4)}.` : '';
            summary = await callExternalChatProvider(
              activeProvider,
              activeModel,
              'Você é um assistente de navegação automotiva em português do Brasil. Dê uma resposta objetiva com os pontos de interesse ou endereços mais relevantes.',
              `Destino pesquisado: "${cleanQuery}".${coordHint}`
            );
            providerUsed = `${activeProvider}:${activeModel}`;

            if (currentAdminConfig.enableMapsGrounding && process.env.GEMINI_API_KEY) {
              await runGeminiSearch('gemini-4-hydrogen').catch(() => {});
            }
          } catch (extErr) {
            if (currentAdminConfig.autoFallbackToGemini && process.env.GEMINI_API_KEY) {
              await runGeminiSearch('gemini-4-hydrogen');
              providerUsed = 'gemini (fallback)';
            } else {
              throw extErr;
            }
          }
        }
      } catch (aiErr) {
        const classified = classifyApiError(aiErr);
        console.warn(`/api/search AI aviso (${classified.status}): ${classified.message}`);
        aiWarning = classified.message;
        quotaExceeded = classified.isQuota;
        providerUsed = 'OSM';
      }

      const directPlaces = await nominatimDirectPromise;

      if (aiWarning && directPlaces.length === 0) {
        res.status(quotaExceeded ? 429 : 500).json({ error: aiWarning, quotaExceeded });
        return;
      }

      let resolvedNominatim = directPlaces;
      if (groundingLinks.length > 0) {
        const topTitles = groundingLinks.slice(0, 3).map((g) => g.title);
        const extraResults = await Promise.all(
          topTitles.map((title) => geocodeNominatim(title, lat, lng, 1).catch(() => []))
        );
        const merged = [...directPlaces];
        for (const list of extraResults) {
          for (const item of list) {
            if (!merged.some((m) => m.place_id === item.place_id)) {
              merged.push(item);
            }
          }
        }
        resolvedNominatim = merged;
      }

      const places = resolvedNominatim.slice(0, 6).map((item, idx) => {
        const matchedGround =
          groundingLinks.find(
            (g) =>
              item.display_name.toLowerCase().includes(g.title.toLowerCase()) ||
              (item.name && g.title.toLowerCase().includes(item.name.toLowerCase()))
          ) || groundingLinks[idx];

        const shortName = item.name || item.display_name.split(',')[0].trim();
        const addressParts = item.display_name
          .split(',')
          .slice(1, 4)
          .map((p) => p.trim())
          .filter(Boolean);

        return {
          id: `osm-${item.place_id}`,
          name: shortName,
          address: addressParts.join(', ') || item.display_name,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          category: item.type || item.class || 'local',
          mapsUri: matchedGround?.uri,
          reviewSnippet: matchedGround?.reviewSnippets?.[0],
          source: matchedGround ? 'Google Maps + OSM' : 'OSM',
        };
      });

      res.json({
        query: cleanQuery,
        summary,
        providerUsed,
        warning: aiWarning,
        quotaExceeded,
        groundingLinks,
        places,
      });
    } catch (error) {
      const classified = classifyApiError(error);
      console.warn(`/api/search falha (${classified.status}): ${classified.message}`);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  // Voice command NLU supporting Gemini, Grok, DeepSeek, Claude, OpenAI
  app.post('/api/voice-intent', async (req, res) => {
    try {
      const { transcript, hasActiveRoute, aiProvider: reqProvider, aiModel: reqModel } = req.body as {
        transcript?: string;
        hasActiveRoute?: boolean;
        aiProvider?: AIProviderId;
        aiModel?: string;
      };
      if (!transcript || !transcript.trim()) {
        res.status(400).json({ error: 'Comando de voz vazio.' });
        return;
      }

      const activeProvider = reqProvider || currentAdminConfig.aiProvider;
      const activeModel = reqModel || currentAdminConfig.aiModel;

      const systemInstruction =
        'Você interpreta comandos de voz de um navegador automotivo em português do Brasil. Ações válidas: navigate (sempre que o usuário pedir para ir, traçar rota, navegar, chegar, levar até um local ou falar um destino/endereço), search (apenas quando pedir explicitamente para listar/buscar estabelecimentos sem pedir rota), start_route (iniciar navegação), stop_route (cancelar/parar navegação), mute (silenciar voz), unmute (ativar voz), dark_mode (modo noturno/escuro), light_mode (modo claro/diurno), recenter (centralizar mapa), next_turn (falar próxima manobra), simulate (simular trajeto), unknown. Em navigate/search, destinationQuery deve conter APENAS o nome limpo do local/endereço sem verbos como "traçar rota para" ou "ir para". Retorne JSON estrito com chaves action, destinationQuery e spokenReply.';

      const runGeminiIntent = async (modelName = 'gemini-4-hydrogen') => {
        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: modelName.startsWith('gemini') ? modelName : 'gemini-4-hydrogen',
          contents: `Comando falado pelo motorista em português: "${transcript.trim()}". Rota ativa no momento: ${hasActiveRoute ? 'sim' : 'não'}. Classifique a intenção e extraia o destino limpo quando houver.`,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                action: { type: Type.STRING },
                destinationQuery: { type: Type.STRING },
                spokenReply: { type: Type.STRING },
              },
              required: ['action', 'destinationQuery', 'spokenReply'],
            },
          },
        });
        const parsed = JSON.parse((response.text ?? '{}').trim()) as {
          action?: string;
          destinationQuery?: string;
          spokenReply?: string;
        };
        return {
          action: parsed.action || 'search',
          destinationQuery: parsed.destinationQuery || transcript.trim(),
          spokenReply: parsed.spokenReply || 'Processando comando.',
          providerUsed: modelName,
        };
      };

      if (activeProvider === 'local-offline') {
        res.status(503).json({ error: 'Motor configurado em modo local offline.' });
        return;
      }

      if (activeProvider === 'gemini') {
        const out = await runGeminiIntent(activeModel);
        res.json(out);
        return;
      }

      try {
        const rawText = await callExternalChatProvider(
          activeProvider,
          activeModel,
          `${systemInstruction} Responda APENAS com um objeto JSON válido, sem markdown.`,
          `Comando falado: "${transcript.trim()}". Rota ativa: ${hasActiveRoute ? 'sim' : 'não'}.`
        );
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText) as {
          action?: string;
          destinationQuery?: string;
          spokenReply?: string;
        };
        res.json({
          action: parsed.action || 'search',
          destinationQuery: parsed.destinationQuery || transcript.trim(),
          spokenReply: parsed.spokenReply || 'Processando comando.',
          providerUsed: `${activeProvider}:${activeModel}`,
        });
      } catch (extErr) {
        if (currentAdminConfig.autoFallbackToGemini && process.env.GEMINI_API_KEY) {
          const fallbackOut = await runGeminiIntent('gemini-4-hydrogen');
          res.json({ ...fallbackOut, providerUsed: 'gemini (fallback)' });
        } else {
          throw extErr;
        }
      }
    } catch (error) {
      const classified = classifyApiError(error);
      console.warn(`/api/voice-intent aviso (${classified.status}): ${classified.message}`);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  function decodePolyline6(str: string): Array<[number, number]> {
    let index = 0;
    let lat = 0;
    let lng = 0;
    const coords: Array<[number, number]> = [];
    while (index < str.length) {
      let b: number;
      let shift = 0;
      let result = 0;
      do {
        b = str.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      lat += result & 1 ? ~(result >> 1) : result >> 1;
      shift = 0;
      result = 0;
      do {
        b = str.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      lng += result & 1 ? ~(result >> 1) : result >> 1;
      coords.push([lat * 1e-6, lng * 1e-6]);
    }
    return coords;
  }

  function mapValhallaManeuver(type?: number): string {
    switch (type) {
      case 1:
      case 2:
      case 3:
        return 'depart';
      case 4:
      case 5:
      case 6:
        return 'arrive';
      case 9:
      case 16:
      case 18:
        return 'slight-right';
      case 10:
      case 11:
      case 20:
      case 22:
      case 23:
        return 'turn-right';
      case 12:
      case 13:
        return 'uturn';
      case 14:
      case 15:
      case 21:
      case 24:
      case 25:
        return 'turn-left';
      case 7:
      case 17:
      case 19:
        return 'slight-left';
      case 26:
      case 27:
        return 'roundabout';
      default:
        return 'straight';
    }
  }

  function cleanPtInstruction(raw?: string): string {
    if (!raw) return 'Siga em frente pela via';
    return raw
      .replace(/^Turn\b/i, 'Vire')
      .replace(/^Keep\b/i, 'Mantenha-se')
      .replace(/^Take\b/i, 'Pegue')
      .replace(/^Bear\b/i, 'Siga')
      .replace(/\btoward\b/gi, 'em direção a')
      .replace(/\bonto\b/gi, 'para')
      .trim();
  }

  async function tryOsrmEndpoint(
    baseUrl: string,
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    timeoutMs: number
  ) {
    const url = `${baseUrl}/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=true`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'VeloceNav-PWA/1.0' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      routes?: Array<{
        distance: number;
        duration: number;
        geometry?: { coordinates?: Array<[number, number]> };
        legs?: Array<{
          steps?: Array<{
            distance: number;
            duration: number;
            name?: string;
            maneuver?: {
              type?: string;
              modifier?: string;
              exit?: number;
              location?: [number, number];
            };
          }>;
        }>;
      }>;
    };

    const route = data.routes?.[0];
    if (!route || !route.geometry?.coordinates?.length) return null;

    const geometry: Array<[number, number]> = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    const rawSteps = route.legs?.[0]?.steps || [];
    const steps = rawSteps.map((st, idx) => {
      const formatted = formatPortugueseManeuver(st);
      const loc = st.maneuver?.location;
      return {
        id: `step-${idx}`,
        instruction: formatted.instruction,
        maneuverKey: formatted.maneuverKey,
        streetName: st.name || '',
        distanceMeters: Math.round(st.distance || 0),
        durationSeconds: Math.round(st.duration || 0),
        lat: loc ? loc[1] : geometry[0][0],
        lng: loc ? loc[0] : geometry[0][1],
      };
    });

    return {
      distanceMeters: Math.round(route.distance),
      durationSeconds: Math.round(route.duration),
      geometry,
      steps,
    };
  }

  async function tryValhallaEndpoint(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    timeoutMs: number
  ) {
    const res = await fetch('https://valhalla1.openstreetmap.de/route', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'VeloceNav-PWA/1.0',
      },
      body: JSON.stringify({
        locations: [
          { lat: origin.lat, lon: origin.lng },
          { lat: destination.lat, lon: destination.lng },
        ],
        costing: 'auto',
        directions_options: { units: 'kilometers', language: 'pt-BR' },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      trip?: {
        legs?: Array<{
          shape?: string;
          summary?: { length?: number; time?: number };
          maneuvers?: Array<{
            type?: number;
            instruction?: string;
            street_names?: string[];
            length?: number;
            time?: number;
            begin_shape_index?: number;
          }>;
        }>;
      };
    };

    const leg = data.trip?.legs?.[0];
    if (!leg?.shape) return null;

    const geometry = decodePolyline6(leg.shape);
    if (geometry.length < 2) return null;

    const rawManeuvers = leg.maneuvers || [];
    const steps = rawManeuvers.map((m, idx) => {
      const shapeIdx = Math.min(geometry.length - 1, Math.max(0, m.begin_shape_index || 0));
      const pt = geometry[shapeIdx] || geometry[0];
      return {
        id: `val-step-${idx}`,
        instruction: cleanPtInstruction(m.instruction),
        maneuverKey: mapValhallaManeuver(m.type),
        streetName: m.street_names?.[0] || '',
        distanceMeters: Math.round((m.length || 0) * 1000),
        durationSeconds: Math.round(m.time || 0),
        lat: pt[0],
        lng: pt[1],
      };
    });

    return {
      distanceMeters: Math.max(100, Math.round((leg.summary?.length || 0) * 1000)),
      durationSeconds: Math.max(30, Math.round(leg.summary?.time || 0)),
      geometry,
      steps,
    };
  }

  // Driving route calculation with multi-engine terrestrial road redundancy (OSRM -> OSM.de -> Valhalla)
  app.post('/api/route', async (req, res) => {
    try {
      const { origin, destination } = req.body as {
        origin?: { lat: number; lng: number };
        destination?: { lat: number; lng: number };
      };
      if (
        !origin ||
        !destination ||
        !Number.isFinite(origin.lat) ||
        !Number.isFinite(origin.lng) ||
        !Number.isFinite(destination.lat) ||
        !Number.isFinite(destination.lng)
      ) {
        res.status(400).json({ error: 'Coordenadas de origem e destino inválidas.' });
        return;
      }

      const result =
        (await tryOsrmEndpoint('https://router.project-osrm.org', origin, destination, 4200).catch(
          () => null
        )) ||
        (await tryOsrmEndpoint(
          'https://routing.openstreetmap.de/routed-car',
          origin,
          destination,
          4500
        ).catch(() => null)) ||
        (await tryValhallaEndpoint(origin, destination, 6500).catch(() => null));

      if (!result) {
        res.status(503).json({
          error: 'Motores rodoviários online temporariamente indisponíveis.',
        });
        return;
      }

      res.json(result);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Erro ao traçar rota.';
      console.error('/api/route error:', error);
      res.status(500).json({ error: msg });
    }
  });

  const ALLOWED_TILE_HOSTS =
    /^([a-d]\.basemaps\.cartocdn\.com|[a-c]\.tile\.openstreetmap\.org|server\.arcgisonline\.com|[a-c]\.tile\.opentopomap\.org)$/;

  app.get('/api/tile-proxy', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
      if (!rawUrl) {
        res.status(400).send('Missing url');
        return;
      }
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' || !ALLOWED_TILE_HOSTS.test(parsed.hostname)) {
        res.status(403).send('Disallowed tile host');
        return;
      }
      const upstream = await fetch(parsed.toString(), {
        headers: {
          'User-Agent': 'VeloceNav-PWA/1.0 (+https://velocenav.app)',
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!upstream.ok) {
        res.status(upstream.status).send('Tile upstream error');
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/png';
      if (!contentType.startsWith('image/')) {
        res.status(415).send('Invalid tile media type');
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=2592000');
      res.send(buf);
    } catch {
      res.status(502).send('Tile fetch failed');
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VeloceNav server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
