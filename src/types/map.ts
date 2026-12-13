/** Bilingual place names and notes, Simplified Chinese first. */
export type MapText = readonly [zh: string, en: string];
export type MapLayer = "door" | "code" | "pickup" | "spawn" | "exfil";
export interface HajinPoint {
  readonly id: string;
  readonly kind: MapLayer;
  /** Original 4096 × 4096 Tac Map pixels, measured from the top left. */
  readonly xy: readonly [number, number];
  readonly grid: string;
  readonly name: MapText;
  readonly note?: MapText;
  readonly area?: boolean;
  readonly alsoDoor?: boolean;
  readonly source: "keys" | "routes" | "community" | "central";
  readonly aliases?: readonly string[];
}

export type MapConnection = readonly [from: string, to: string];
