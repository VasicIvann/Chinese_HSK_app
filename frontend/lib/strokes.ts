/**
 * Stroke outlines and order of the characters of the HSK lists and of the cards
 * (hanzi-writer-data, from Make Me a Hanzi; Arphic Public License, public/strokes/ARPHICPL.TXT).
 */

export type CharacterStrokes = { strokes: string[]; medians: number[][][]; radStrokes?: number[] };

const cache = new Map<string, Promise<CharacterStrokes>>();

export function loadStrokes(char: string): Promise<CharacterStrokes> {
  const known = cache.get(char);
  if (known) return known;
  const request = fetch(`/strokes/${char.codePointAt(0)!.toString(16)}.json`).then((r) => {
    if (!r.ok) throw new Error(`strokes of ${char}: ${r.status}`);
    return r.json() as Promise<CharacterStrokes>;
  });
  cache.set(char, request);
  request.catch(() => cache.delete(char)); // tried again next time
  return request;
}

const HAN = /[\u3400-\u9fff]/;
export const hanCharacters = (text: string): string[] => [...text].filter((c) => HAN.test(c));
