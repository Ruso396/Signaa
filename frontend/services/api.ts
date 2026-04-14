import { Platform } from 'react-native';

const DEFAULT_API_BASE =
  Platform.OS === 'android' ? 'cczzzzzz' : 'http://localhost:8000';
const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_BASE;

export interface ProcessResponse {
  gestures: string[];
}

export async function processText(text: string): Promise<ProcessResponse> {
  try {
    const res = await fetch(`${API_BASE}/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.trim() }),
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return (await res.json()) as ProcessResponse;
  } catch (e) {
    if (e instanceof TypeError && e.message.includes('fetch'))
      throw new Error('Network failed. Is the backend running at ' + API_BASE + '?');
    throw e;
  }
}
