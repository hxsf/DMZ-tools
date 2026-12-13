import type { HajinPoint, MapLayer } from "../types/map";
import { hajinPoints, mapConnections } from "./hajin";

const byId = new Map(hajinPoints.map((point) => [point.id, point]));

export function linkedLocations(id: string) {
  return mapConnections.flatMap(([from, to]) => {
    const point = from === id ? byId.get(to) : to === id ? byId.get(from) : undefined;
    return point ? [point] : [];
  });
}

function normalize(query: string) {
  return query
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s·–-]/g, "");
}

const searchEntries = hajinPoints.map((point) => ({
  point,
  terms: [point.grid, ...point.name, ...(point.aliases ?? []), ...(point.note ?? [])].map(
    normalize,
  ),
}));

export function findLocations(layers: ReadonlySet<MapLayer>, query: string) {
  const words = query.trim().split(/\s+/).map(normalize);
  return searchEntries
    .filter(
      ({ point, terms }) =>
        (layers.has(point.kind) || (point.alsoDoor && layers.has("door"))) &&
        words.every((word) => terms.some((term) => term.includes(word))),
    )
    .map((entry) => entry.point);
}

interface MarkerGroup {
  x: number;
  y: number;
  points: HajinPoint[];
}

/** Group pins in screen pixels, independently of panning. Keep the selected point exact. */
export function groupMarkers(points: readonly HajinPoint[], scale: number, selected?: HajinPoint) {
  const groups: MarkerGroup[] = [];
  for (const point of points) {
    const [x, y] = point.xy;
    const nearby = groups.find((group) => Math.hypot(group.x - x, group.y - y) * scale < 34);
    if (!nearby) {
      groups.push({ x, y, points: [point] });
    } else {
      nearby.points.push(point);
      if (point === selected) {
        nearby.x = x;
        nearby.y = y;
      }
    }
  }
  return groups;
}

const sourceLinks = {
  keys: "https://dmztracker.com/zh/keys/",
  routes: "https://dmztracker.com/zh/tactics/",
  community:
    "https://github.com/Odinn-DMZ/hajin-dmz-intel/blob/15dfd519eb76049eba7bfb48885b844fb3a10a17/data.json",
  central: "https://codcentral.net/blog/mw4-dmz-map/",
};

export function guideUrl(point: HajinPoint, language: number) {
  const id = point.id;
  if (/^(hospital-chem|lab-)/.test(id))
    return "https://codcentral.net/blog/mw4-dmz-hospital-chemical-lockers-key/";
  if (id === "casino-office")
    return "https://codcentral.net/blog/mw4-dmz-heavenly-luck-casino-hidden-room/";
  if (id === "air-base-armory-card")
    return "https://codcentral.net/blog/mw4-dmz-air-base-armory-card/";
  if (point.source === "central" && point.kind === "pickup") {
    const slug = id.replace(/-[a-j]\d-pickup$/, "");
    return `https://codcentral.net/blog/mw4-dmz-${slug}-key/`;
  }
  if (point.source === "keys" && point.kind === "door") {
    const slug = id.replace(/-[a-j]\d$/, "");
    return (language === 0 ? sourceLinks.keys : sourceLinks.keys.replace("/zh/", "/")) + slug + "/";
  }
  const source = sourceLinks[point.source];
  return language === 0 ? source : source.replace("/zh/", "/");
}
