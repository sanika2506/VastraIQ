"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { Point } from "./shop-map-data";
import type { ShopRoute } from "./shop-route";
import type { T } from "./client";

export type MapPin = Point & { id: string; label: string };
export type MapArea = {
  south: number;
  west: number;
  north: number;
  east: number;
};

export default function MapCanvas({
  t,
  label,
  unavailable,
  pins,
  selected,
  viewer,
  route,
  routeSummary,
  onSelect,
  onPick,
  onArea,
  areaLabel,
  fitLabel,
  centerLabel,
}: {
  t: T;
  label: string;
  unavailable: string;
  pins: MapPin[];
  selected?: string;
  viewer?: Point | null;
  route?: ShopRoute | null;
  routeSummary?: string;
  onSelect?: (id: string) => void;
  onPick?: (point: Point) => void;
  onArea?: (area: MapArea | null) => void;
  areaLabel?: string;
  fitLabel?: string;
  centerLabel?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const hasFitted = useRef(false);
  const callbacks = useRef({ onSelect, onPick });
  const [tileError, setTileError] = useState(false);
  const attribution = t("contributors", "योगदानकर्ता", "योगदानकर्ते");
  useEffect(() => {
    callbacks.current = { onSelect, onPick };
  }, [onSelect, onPick]);

  useEffect(() => {
    const node = container.current!;
    const instance = L.map(node, {
      scrollWheelZoom: false,
      maxZoom: 19,
      zoomControl: false,
    });
    instance.setView([21, 78.5], 5);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    })
      .on("tileerror", () => setTileError(true))
      .on("tileload", () => setTileError(false))
      .addTo(instance);
    L.control.scale({ imperial: false }).addTo(instance);
    instance.on("click", ({ latlng }: L.LeafletMouseEvent) =>
      callbacks.current.onPick?.(latlng.wrap()),
    );
    map.current = instance;
    markers.current = L.layerGroup().addTo(instance);
    const resize = new ResizeObserver(() =>
      instance.invalidateSize({ pan: false }),
    );
    resize.observe(node);
    return () => {
      resize.disconnect();
      instance.remove();
      map.current = null;
      markers.current = null;
      hasFitted.current = false;
    };
  }, []);

  useEffect(() => {
    const control = map.current?.attributionControl;
    const credit =
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> ' +
      attribution;
    control?.addAttribution(credit);
    return () => {
      control?.removeAttribution(credit);
    };
  }, [attribution]);

  const zoomInTitle = t("Zoom in", "बड़ा करें", "मोठे करा");
  const zoomOutTitle = t("Zoom out", "छोटा करें", "लहान करा");
  useEffect(() => {
    if (!map.current) return;
    const controls = L.control
      .zoom({ zoomInTitle, zoomOutTitle })
      .addTo(map.current);
    return () => {
      controls.remove();
    };
  }, [zoomInTitle, zoomOutTitle]);

  useEffect(() => {
    const instance = map.current;
    const group = markers.current;
    if (!instance || !group) return;
    group.clearLayers();
    for (const pin of pins) {
      const current = pin.id === selected;
      const marker = L.marker(pin, {
        title: pin.label,
        alt: pin.label,
        icon: L.divIcon({
          className: current ? "shop-pin shop-pin-selected" : "shop-pin",
          iconSize: [24, 24],
          iconAnchor: [12, 21],
        }),
        zIndexOffset: current ? 500 : 0,
      });
      const tooltip = document.createElement("span");
      tooltip.textContent = pin.label;
      marker.bindTooltip(tooltip, { direction: "top", offset: [0, -18] });
      marker.on("click", () => callbacks.current.onSelect?.(pin.id));
      marker.addTo(group);
    }
    if (viewer)
      L.circleMarker(viewer, {
        radius: 7,
        color: "#2462a2",
        fillOpacity: 0.9,
      }).addTo(group);
    if (!hasFitted.current && pins.length) {
      instance.fitBounds(L.latLngBounds(pins), {
        padding: [32, 32],
        maxZoom: onPick ? 16 : 13,
      });
      hasFitted.current = true;
    }
  }, [pins, selected, viewer, onPick]);

  useEffect(() => {
    if (viewer) map.current?.setView(viewer, 13);
  }, [viewer]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !route || !viewer) return;
    const outline = L.polyline(route.path, {
      color: "#fff",
      weight: 9,
      interactive: false,
    }).addTo(instance);
    const line = L.polyline(route.path, {
      className: "shop-route-line",
      color: "#175bd4",
      weight: 5,
      interactive: false,
    }).addTo(instance);
    const bounds = line.getBounds().extend(viewer);
    const destination = pins.find((pin) => pin.id === selected);
    if (destination) bounds.extend(destination);
    instance.fitBounds(bounds, {
      paddingTopLeft: [48, 70],
      paddingBottomRight: [32, 40],
      maxZoom: 17,
      animate: false,
    });
    return () => {
      line.remove();
      outline.remove();
    };
  }, [route, viewer, pins, selected]);

  useEffect(() => {
    const pin = pins.find((candidate) => candidate.id === selected);
    if (pin && !route) map.current?.panInside(pin, { padding: [38, 38] });
  }, [pins, selected, route]);

  function showArea() {
    const bounds = map.current?.getBounds();
    if (bounds)
      onArea?.({
        south: bounds.getSouth(),
        west: bounds.getWest(),
        north: bounds.getNorth(),
        east: bounds.getEast(),
      });
  }

  return (
    <div className="shop-map-shell">
      {route && (
        <strong role="status" className="shop-route-summary">
          {routeSummary}
        </strong>
      )}
      <div
        ref={container}
        className="shop-map-canvas"
        role="region"
        aria-label={label}
      />
      <div className="shop-map-controls">
        {onArea && (
          <button type="button" className="light" onClick={showArea}>
            {areaLabel}
          </button>
        )}
        {onArea && (
          <button
            type="button"
            className="light"
            onClick={() => {
              onArea(null);
              if (pins.length)
                map.current?.fitBounds(L.latLngBounds(pins), {
                  padding: [32, 32],
                  maxZoom: 13,
                });
            }}
          >
            {fitLabel}
          </button>
        )}
        {onPick && (
          <button
            type="button"
            className="light"
            onClick={() => {
              const center = map.current?.getCenter().wrap();
              if (center) onPick(center);
            }}
          >
            {centerLabel}
          </button>
        )}
      </div>
      {tileError && (
        <p className="shop-map-message" role="status">
          {unavailable}
        </p>
      )}
    </div>
  );
}
