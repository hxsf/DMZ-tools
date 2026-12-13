import { useMemo, useState } from "preact/hooks";
import { Trans, useTranslation } from "react-i18next";
import { MapViewport, type MapViewState } from "../components/MapViewport";
import { Icon } from "../components/Icon";
import { regions } from "../data/hajin";
import { findLocations, groupMarkers, linkedLocations, guideUrl } from "../data/map";
import type { HajinPoint, MapLayer } from "../types/map";
import { appPath } from "../paths";
import mapImage from "../assets/third-party/maps/hajin.webp";
import "../styles/map.css";

const layers: readonly MapLayer[] = ["door", "code", "pickup", "spawn", "exfil"];
const symbols = {
  door: "lock",
  code: "password",
  pickup: "key",
  spawn: "spawn",
  exfil: "exit",
} as const;
interface MarkersProps {
  view: MapViewState;
  points: readonly HajinPoint[];
  selected?: HajinPoint;
  language: number;
  onSelect: (point: HajinPoint) => void;
  onGroup: (points: HajinPoint[], scale: number) => void;
}

// Place labels in free space around the landmark. Offsets are screen pixels.
function regionLabels(groups: ReturnType<typeof groupMarkers>, language: number, scale: number) {
  const labels: { name: string; left: number; top: number; halfWidth: number }[] = [];
  for (const region of regions) {
    const name = region.name[language];
    const halfWidth = name.length * (language === 0 ? 6.5 : 4) + 3;
    const left = region.xy[0] * scale;
    for (const dy of [-28, 28, -48, 48, 0]) {
      const top = region.xy[1] * scale + dy;
      if (
        groups.some(
          (p) => Math.abs(p.x * scale - left) < halfWidth + 24 && Math.abs(p.y * scale - top) < 26,
        )
      )
        continue;
      if (
        labels.some(
          (l) => Math.abs(l.left - left) < l.halfWidth + halfWidth && Math.abs(l.top - top) < 18,
        )
      )
        continue;
      labels.push({ name, left, top, halfWidth });
      break;
    }
  }
  return labels;
}

function MapMarkers({ view, points, selected, language, onSelect, onGroup }: MarkersProps) {
  const { t } = useTranslation();
  const groups = useMemo(
    () => groupMarkers(points, view.scale, selected),
    [points, view.scale, selected],
  );
  const { scale, width, height } = view;
  const originX = width / 2 - view.x * scale;
  const originY = height / 2 - view.y * scale;
  const labels = useMemo(() => regionLabels(groups, language, scale), [groups, language, scale]);
  return (
    <>
      <img
        class="hajin-base"
        src={mapImage}
        alt=""
        draggable={false}
        style={{
          width: 4096 * scale,
          height: 4096 * scale,
          transform: `translate3d(${originX}px,${originY}px,0)`,
        }}
      />
      {labels.map(({ name, left, top }) => (
        <span key={name} class="hajin-place" style={{ left: originX + left, top: originY + top }}>
          {name}
        </span>
      ))}
      {groups.map(({ x, y, points: members }) => {
        const left = originX + x * scale;
        const top = originY + y * scale;
        if (left < -28 || top < -28 || left > width + 28 || top > height + 28) return undefined;
        const current = selected && members.includes(selected);
        const point = current ? selected : members[0];
        const multi = members.length > 1;
        const label = multi ? t("map.cluster", { count: members.length }) : point.name[language];
        return (
          <button
            key={members[0].id}
            class={`hajin-pin hajin-${point.kind}${current ? " is-current" : ""}${multi ? " is-group" : ""}`}
            type="button"
            title={multi ? members.map((p) => p.name[language]).join(" · ") : label}
            aria-label={label}
            aria-pressed={current ?? false}
            style={{ left, top }}
            onClick={() => (multi ? onGroup(members, scale) : onSelect(point))}
          >
            <Icon name={symbols[point.kind]} />
            {multi && <span class="hajin-count">{members.length}</span>}
            <span aria-hidden="true" class="hajin-tag">
              {point.name[language]}
            </span>
          </button>
        );
      })}
      <a
        class="hajin-credit"
        href={appPath("/third-party/hajin-map.md")}
        target="_blank"
        rel="noreferrer"
      >
        <Trans t={t} i18nKey="map.mapCredit" />
      </a>
    </>
  );
}

interface ResultsProps {
  points: readonly HajinPoint[];
  language: number;
  onSelect: (point: HajinPoint) => void;
}

function Results({ points, language, onSelect }: ResultsProps) {
  return (
    <div class="hajin-results">
      {points.map((point) => (
        <button
          type="button"
          key={point.id}
          class={`hajin-result hajin-${point.kind}`}
          onClick={() => onSelect(point)}
        >
          <Icon name={symbols[point.kind]} />
          <span>{point.name[language]}</span>
          <span class="hajin-grid">{point.grid}</span>
        </button>
      ))}
    </div>
  );
}

function PlaceDetails({
  point,
  language,
  onSelect,
}: {
  point: HajinPoint;
  language: number;
  onSelect: (point: HajinPoint) => void;
}) {
  const { t } = useTranslation();
  const related = linkedLocations(point.id);
  const fallback =
    point.kind === "exfil"
      ? "map.exfilNote"
      : /^spawn-\d+$/.test(point.id)
        ? "map.spawnNote"
        : "map.missionNote";
  return (
    <div class={`hajin-detail hajin-${point.kind}`}>
      <div class="hajin-kind">
        <Icon name={symbols[point.kind]} />
        <Trans t={t} i18nKey={`map.${point.kind}`} />
        <span class="hajin-grid">{point.grid}</span>
        {point.area && (
          <span class="hajin-area">
            <Trans t={t} i18nKey="map.area" />
          </span>
        )}
      </div>
      <h2>{point.name[language]}</h2>
      <div class="hajin-other" lang={language === 0 ? "en" : "zh-CN"}>
        {point.name[1 - language]}
      </div>
      <p>{point.note ? point.note[language] : <Trans t={t} i18nKey={fallback} />}</p>
      {point.alsoDoor && (
        <div class="hajin-access">
          <Icon name="key" />
          <Trans t={t} i18nKey="map.branch" />
        </div>
      )}
      {related.length > 0 && (
        <>
          <h3>
            <Trans t={t} i18nKey="map.related" />
          </h3>
          <Results points={related} language={language} onSelect={onSelect} />
        </>
      )}
      <a class="hajin-source" href={guideUrl(point, language)} target="_blank" rel="noreferrer">
        <Trans t={t} i18nKey="map.guide" />
      </a>
    </div>
  );
}

export default function MapView() {
  const { t, i18n } = useTranslation();
  const language = i18n.language.startsWith("zh") ? 0 : 1;
  const [enabled, setEnabled] = useState<ReadonlySet<MapLayer>>(
    new Set(["door", "code", "pickup"]),
  );
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<HajinPoint>();
  const [group, setGroup] = useState<readonly HajinPoint[]>();
  const [shown, setShown] = useState(false);
  const [focus, setFocus] = useState<{ x: number; y: number; scale: number }>();
  const filtered = useMemo(() => findLocations(enabled, search), [enabled, search]);
  const results = group ?? filtered;

  function showResults(open: boolean) {
    setSelected(undefined);
    setGroup(undefined);
    setShown(open);
  }
  function select(point: HajinPoint) {
    if (group && !group.includes(point)) setGroup(undefined);
    if (!filtered.includes(point)) {
      setEnabled(new Set([...enabled, point.kind]));
      setSearch("");
    }
    setSelected(point);
    setShown(true);
    setFocus({ x: point.xy[0], y: point.xy[1], scale: 1.55 });
  }
  function inspect(members: HajinPoint[], scale: number) {
    const x = members.reduce((sum, p) => sum + p.xy[0], 0) / members.length;
    const y = members.reduce((sum, p) => sum + p.xy[1], 0) / members.length;
    setFocus({ x, y, scale: Math.min(4, scale * 2.5) });
    setGroup(members);
    setSelected(undefined);
    setShown(true);
  }
  function toggle(layer: MapLayer) {
    const next = new Set(enabled);
    if (next.has(layer)) next.delete(layer);
    else next.add(layer);
    setEnabled(next);
    showResults(Boolean(search.trim()) || !next.size);
  }
  function searchFor(value: string) {
    setSearch(value);
    showResults(Boolean(value.trim()));
    setFocus({ x: 0, y: 0, scale: 0 });
  }
  function back() {
    if (selected) setSelected(undefined);
    else showResults(true);
  }
  const narrowed = Boolean(group || selected);
  return (
    <section
      class="hajin-page"
      aria-label={t("map.surface")}
      onKeyDown={(event) => {
        if (event.key === "Escape") showResults(false);
      }}
    >
      <div class="hajin-toolbar">
        <form
          class="catalog-search hajin-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (filtered[0]) select(filtered[0]);
          }}
        >
          <Icon name="search" />
          <input
            type="search"
            value={search}
            aria-label={t("map.search")}
            placeholder={t("map.search")}
            onInput={(event) => searchFor(event.currentTarget.value)}
          />
          {search && (
            <button type="button" aria-label={t("map.clearSearch")} onClick={() => searchFor("")}>
              <Icon name="x" />
            </button>
          )}
        </form>
        <button
          type="button"
          class="hajin-open"
          aria-expanded={shown}
          onClick={() => showResults(!shown)}
        >
          <Icon name="list" />
          <Trans t={t} i18nKey="map.list" />
        </button>
        <div class="hajin-filters" role="group" aria-label={t("map.layers")}>
          {layers.map((layer) => (
            <button
              class={`hajin-${layer}`}
              key={layer}
              type="button"
              aria-pressed={enabled.has(layer)}
              onClick={() => toggle(layer)}
            >
              <Icon name={symbols[layer]} />
              <Trans t={t} i18nKey={`map.${layer}`} />
            </button>
          ))}
        </div>
      </div>
      <div class="hajin-body">
        <MapViewport focus={focus}>
          {(view) => (
            <MapMarkers
              view={view}
              points={filtered}
              selected={selected}
              language={language}
              onSelect={select}
              onGroup={inspect}
            />
          )}
        </MapViewport>
        <aside class={`hajin-panel${shown ? " is-shown" : ""}`} aria-label={t("map.list")}>
          <div class="hajin-panel-bar">
            {narrowed ? (
              <button type="button" onClick={back}>
                <Icon name="back" />
                <Trans t={t} i18nKey="map.back" />
              </button>
            ) : (
              <strong>
                <Trans t={t} i18nKey="map.matches" values={{ count: filtered.length }} />
              </strong>
            )}
            {group && !selected && (
              <span>
                <Trans t={t} i18nKey="map.cluster" values={{ count: group.length }} />
              </span>
            )}
            <button
              class="hajin-close"
              type="button"
              aria-label={t("common.close")}
              onClick={() => showResults(false)}
            >
              <Icon name="x" />
            </button>
          </div>
          <div class="hajin-scroll" key={selected?.id ?? group?.[0].id ?? search}>
            {selected ? (
              <PlaceDetails point={selected} language={language} onSelect={select} />
            ) : (
              <Results points={results} language={language} onSelect={select} />
            )}
            {!selected && results.length === 0 && (
              <div class="hajin-empty">
                <Trans t={t} i18nKey="map.none" />
                {enabled.size < layers.length && (
                  <button type="button" onClick={() => setEnabled(new Set(layers))}>
                    <Trans t={t} i18nKey="map.all" />
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
