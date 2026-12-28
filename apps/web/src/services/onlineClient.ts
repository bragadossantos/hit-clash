/**
 * Cliente REST e WebSocket para ligar a PWA ao backend Django (Fase 3).
 */
const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1';

const WS_BASE_URL =
  import.meta.env.VITE_WS_URL ?? 'ws://localhost:8000/ws';

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
  };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = (await response.json()) as T | ApiErrorPayload;
  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && 'error' in data
        ? data.error.message
        : `Erro HTTP ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export interface RoomEnvelope<T = Record<string, unknown>> {
  type: string;
  payload: T;
  ts: string;
}

export function createRoomSocket(
  roomCode: string,
  accessToken: string,
  onMessage: (message: RoomEnvelope) => void,
): WebSocket {
  const url = `${WS_BASE_URL}/rooms/${encodeURIComponent(roomCode.toUpperCase())}/?token=${encodeURIComponent(accessToken)}`;
  const socket = new WebSocket(url);

  socket.addEventListener('message', (event) => {
    try {
      const parsed = JSON.parse(String(event.data)) as RoomEnvelope;
      onMessage(parsed);
    } catch {
      // Ignora mensagens malformadas
    }
  });

  return socket;
}
