import type { VoiceIntentResult } from '../types/navigation';

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingDegrees(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function formatDistancePt(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '0 m';
  if (meters < 1000) {
    const rounded = meters < 100 ? Math.round(meters / 10) * 10 : Math.round(meters / 50) * 50;
    return `${Math.max(10, rounded)} m`;
  }
  const km = meters / 1000;
  return km >= 10 ? `${Math.round(km)} km` : `${km.toFixed(1).replace('.', ',')} km`;
}

export function formatDurationPt(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '1 min';
  const totalMin = Math.max(1, Math.round(seconds / 60));
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function formatEtaTime(secondsFromNow: number): string {
  const eta = new Date(Date.now() + Math.max(0, secondsFromNow) * 1000);
  return eta.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

let lastSpokenText = '';
let lastSpokenAt = 0;

export function speakPortuguese(text: string, muted: boolean, force = false): void {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const trimmed = text.trim();
  if (!trimmed) return;

  const now = Date.now();
  if (!force && trimmed === lastSpokenText && now - lastSpokenAt < 5000) {
    return;
  }
  lastSpokenText = trimmed;
  lastSpokenAt = now;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.03;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const ptVoice =
      voices.find((v) => v.lang.toLowerCase() === 'pt-br') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (ptVoice) {
      utterance.voice = ptVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function hasRouteCommandIntent(transcript: string): boolean {
  const lower = transcript
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return /\b(ir|va|vai|leve|levar|guia|guiar|tracar|trace|rota|navegar|navegue|chegar|caminho|destino)\b/.test(
    lower
  );
}

/**
 * Deterministic Portuguese voice intent parser used offline or as instant local fallback.
 */
export function parseOfflineVoiceIntent(transcript: string): VoiceIntentResult {
  const raw = transcript.trim();
  const lower = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/(cancelar|parar|encerrar|fechar)\s*(a\s*)?(rota|navegacao|trajeto)/.test(lower)) {
    return {
      action: 'stop_route',
      destinationQuery: '',
      spokenReply: 'Rota cancelada.',
    };
  }
  if (/(silenciar|calar|desativar)\s*(a\s*)?(voz|som|audio)/.test(lower) || lower === 'mudo') {
    return {
      action: 'mute',
      destinationQuery: '',
      spokenReply: 'Orientação por voz silenciada.',
    };
  }
  if (/(ativar|ligar|voltar)\s*(a\s*)?(voz|som|audio)/.test(lower)) {
    return {
      action: 'unmute',
      destinationQuery: '',
      spokenReply: 'Orientação por voz ativada.',
    };
  }
  if (/modo\s*(noturno|escuro|noite)/.test(lower)) {
    return {
      action: 'dark_mode',
      destinationQuery: '',
      spokenReply: 'Modo noturno ativado.',
    };
  }
  if (/modo\s*(claro|diurno|dia)/.test(lower)) {
    return {
      action: 'light_mode',
      destinationQuery: '',
      spokenReply: 'Modo diurno ativado.',
    };
  }
  if (/(centralizar|minha\s*posicao|onde\s*estou)/.test(lower)) {
    return {
      action: 'recenter',
      destinationQuery: '',
      spokenReply: 'Centralizando no veículo.',
    };
  }
  if (/(proxima\s*(curva|manobra|instrucao)|para\s*onde\s*eu\s*vou)/.test(lower)) {
    return {
      action: 'next_turn',
      destinationQuery: '',
      spokenReply: '',
    };
  }
  if (/(iniciar|comecar|navegar).*(em\s*movimento|veiculo\s*em\s*movimento)/.test(lower)) {
    return {
      action: 'start_moving',
      destinationQuery: '',
      spokenReply: 'Iniciando navegação com o veículo em movimento.',
    };
  }
  if (/(simular|demonstrar)\s*(trajeto|rota|direcao)?/.test(lower)) {
    return {
      action: 'simulate',
      destinationQuery: '',
      spokenReply: 'Iniciando navegação com o veículo em movimento.',
    };
  }
  if (/^(iniciar|comecar)\s*(navegacao|rota|trajeto)?$/.test(lower)) {
    return {
      action: 'start_route',
      destinationQuery: '',
      spokenReply: 'Iniciando navegação.',
    };
  }

  // Strip natural Portuguese navigation/search lead-ins (accent-insensitive via Unicode NFD)
  const stripped = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(
      /^(?:por\s+favor\s+|ei\s+carro\s+|ok\s+|quero\s+|preciso\s+|pode\s+|gostaria\s+de\s+)*/i,
      ''
    )
    .replace(
      /^(?:tra[cç]ar\s+(?:uma\s+)?rota\s+(?:para|pra|ate|ao|a|no|na)|rota\s+(?:para|pra|ate|ao|a|no|na)|me\s+(?:leve|guie|guia)\s+(?:para|pra|ate|ao|a|no|na)|navegar\s+(?:para|pra|ate|ao|a)|como\s+chegar\s+(?:para|em|no|na|ao|a|ate)|(?:ir|va|vai|levar)\s+(?:para|pra|ate|ao|a|no|na)|destino\s+(?:para|e)?|buscar|procurar|encontrar|pesquisar)\s+/i,
      ''
    )
    .replace(/^(?:o|a|os|as|um|uma)\s+/i, '')
    .trim();

  const isPureSearch =
    /^(buscar|procurar|encontrar|pesquisar|onde\s+fica)\b/i.test(lower) &&
    !hasRouteCommandIntent(raw);

  const destinationQuery = stripped || raw;

  return {
    action: isPureSearch ? 'search' : 'navigate',
    destinationQuery,
    spokenReply: isPureSearch
      ? `Buscando ${destinationQuery}.`
      : `Traçando rota para ${destinationQuery}.`,
  };
}
