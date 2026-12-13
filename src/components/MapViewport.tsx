import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { useTranslation } from "react-i18next";
import { Icon } from "./Icon";
import "./MapViewport.css";

interface Point {
  x: number;
  y: number;
}

interface Camera extends Point {
  scale: number;
}

export interface MapViewState extends Camera {
  width: number;
  height: number;
}

interface Props {
  focus?: Camera;
  children: (view: MapViewState) => ComponentChildren;
}

const mapSize = 4096;
const maxScale = 4;

function fitScale(view: MapViewState) {
  return Math.min(maxScale, Math.min(view.width, view.height) / 2700);
}

function home(view: MapViewState) {
  return { ...view, x: 2048, y: 2080, scale: fitScale(view) };
}

function constrain(view: MapViewState, camera: Camera) {
  const scale = Math.max(fitScale(view), Math.min(maxScale, camera.scale));
  function axis(center: number, length: number) {
    const inset = Math.min(mapSize / 2, length / (2 * scale));
    return Math.max(inset, Math.min(mapSize - inset, center));
  }
  return { ...view, x: axis(camera.x, view.width), y: axis(camera.y, view.height), scale };
}

// 将手势开始时锚点下的地图像素移动到新锚点，滚轮、单指和双指共用此变换。
function move(view: MapViewState, factor: number, from: Point, to: Point) {
  const scale = Math.max(fitScale(view), Math.min(maxScale, view.scale * factor));
  return constrain(view, {
    x: view.x + (from.x - view.width / 2) / view.scale - (to.x - view.width / 2) / scale,
    y: view.y + (from.y - view.height / 2) / view.scale - (to.y - view.height / 2) / scale,
    scale,
  });
}

function gesture(points: Map<number, Point>) {
  const [first, second] = points.values();
  if (!second) return { center: first, distance: 1 };
  return {
    center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
  };
}

function localPoint(host: HTMLElement, event: MouseEvent) {
  const rect = host.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

export function MapViewport({ focus, children }: Props) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const dragged = useRef(false);
  const [view, setView] = useState<MapViewState>({
    width: 0,
    height: 0,
    x: 2048,
    y: 2080,
    scale: 1,
  });

  useLayoutEffect(() => {
    const node = host.current;
    if (!node) return;
    const resize = () => {
      const width = node.clientWidth;
      const height = node.clientHeight;
      if (!width || !height) return;
      setView((current) => {
        const next = { ...current, width, height };
        return !current.width || current.scale === fitScale(current)
          ? home(next)
          : constrain(next, current);
      });
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const anchor = localPoint(node, event);
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? node.clientHeight : 1;
      const factor = 2 ** ((-event.deltaY * unit) / 360);
      setView((current) => move(current, factor, anchor, anchor));
    };
    const observer = new ResizeObserver(resize);
    resize();
    observer.observe(node);
    node.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      node.removeEventListener("wheel", wheel);
    };
  }, []);

  useLayoutEffect(() => {
    setView((current) => (focus?.scale ? constrain(current, focus) : home(current)));
  }, [focus]);

  function capture(node: HTMLElement) {
    dragged.current = true;
    for (const id of pointers.current.keys()) node.setPointerCapture(id);
  }

  function start(event: PointerEvent) {
    const node = host.current;
    const active = pointers.current;
    if (!node || event.button !== 0 || active.size >= 2) return;
    if (active.size === 0) dragged.current = false;
    if (event.target instanceof Element && event.target.closest(".map-viewport-controls")) return;
    active.set(event.pointerId, localPoint(node, event));
    if (active.size === 2) {
      capture(node);
      return;
    }
    // 保留点按时的按钮目标，确认拖动后才把捕获移交给地图。
    const target = event.target instanceof Element ? event.target.closest("button, a") : undefined;
    (target ?? node).setPointerCapture(event.pointerId);
  }

  function drag(event: PointerEvent) {
    const node = host.current;
    const active = pointers.current;
    const last = active.get(event.pointerId);
    if (!node || !last) return;
    const next = localPoint(node, event);
    if (!dragged.current) {
      if (Math.hypot(next.x - last.x, next.y - last.y) < 5) return;
      capture(node);
    }
    const before = gesture(active);
    active.set(event.pointerId, next);
    const after = gesture(active);
    setView((current) =>
      move(current, after.distance / before.distance, before.center, after.center),
    );
  }

  function end(event: PointerEvent) {
    pointers.current.delete(event.pointerId);
  }

  function zoom(factor: number) {
    setView((current) => constrain(current, { ...current, scale: current.scale * factor }));
  }

  function keyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = 70 / view.scale;
    switch (event.key) {
      case "ArrowLeft":
        setView(constrain(view, { ...view, x: view.x - step }));
        break;
      case "ArrowRight":
        setView(constrain(view, { ...view, x: view.x + step }));
        break;
      case "ArrowUp":
        setView(constrain(view, { ...view, y: view.y - step }));
        break;
      case "ArrowDown":
        setView(constrain(view, { ...view, y: view.y + step }));
        break;
      case "+":
      case "=":
        zoom(1.5);
        break;
      case "-":
        zoom(1 / 1.5);
        break;
      case "Home":
        setView(home);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    <div
      ref={host}
      class="map-viewport"
      role="region"
      aria-label={t("map.surface")}
      tabIndex={0}
      onKeyDown={keyDown}
      onPointerDown={start}
      onPointerMove={drag}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={(event) => {
        if (!host.current?.hasPointerCapture(event.pointerId)) end(event);
      }}
      onClickCapture={(event) => {
        if (dragged.current && event.detail > 0) {
          event.stopPropagation();
          event.preventDefault();
        }
      }}
      onDragStart={(event) => event.preventDefault()}
    >
      {view.width > 0 && children(view)}
      <div class="map-viewport-controls">
        <button
          type="button"
          aria-label={t("map.zoomIn")}
          title={t("map.zoomIn")}
          disabled={view.scale >= maxScale}
          onClick={() => zoom(1.5)}
        >
          <Icon name="plus" />
        </button>
        <button
          type="button"
          aria-label={t("map.zoomOut")}
          title={t("map.zoomOut")}
          disabled={view.scale <= fitScale(view)}
          onClick={() => zoom(1 / 1.5)}
        >
          <Icon name="minus" />
        </button>
        <button
          type="button"
          aria-label={t("map.reset")}
          title={t("map.reset")}
          onClick={() => setView(home)}
        >
          <Icon name="focus" />
        </button>
      </div>
    </div>
  );
}
