import type { Point } from "./shop-map-data";

export type ShopRoute = {
  path: [number, number][];
  metres: number;
  minutes: number;
};

const profiles: Record<string, string> = {
  driving: "car",
  walking: "foot",
  bicycling: "bike",
};

let nextRequest = 0;

export async function getShopRoute(
  origin: Point,
  destination: Point,
  mode: string,
  signal: AbortSignal,
): Promise<ShopRoute> {
  const profile = profiles[mode];
  if (!profile) throw new Error("Unsupported mode");
  // Space requests to the shared public routing server at least a second apart.
  const delay = Math.max(0, nextRequest - Date.now());
  nextRequest = Date.now() + delay + 1050;
  if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
  signal.throwIfAborted();
  const coordinates = [origin, destination]
    .map(({ lng, lat }) => `${lng.toFixed(5)},${lat.toFixed(5)}`)
    .join(";");
  const response = await fetch(
    `https://routing.openstreetmap.de/routed-${profile}/route/v1/driving/${coordinates}?overview=full&geometries=geojson`,
    { signal, cache: "no-store", credentials: "omit" },
  );
  if (!response.ok) throw new Error("Routing unavailable");
  const data = await response.json();
  const route = data.routes?.[0];
  const points = route?.geometry?.coordinates;
  if (
    data.code !== "Ok" ||
    !Array.isArray(points) ||
    points.length < 2 ||
    !Number.isFinite(route.distance) ||
    !Number.isFinite(route.duration) ||
    route.distance < 0 ||
    route.duration < 0
  )
    throw new Error("No route");
  return {
    path: points.map(([lng, lat]) => {
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        Math.abs(lat) > 90 ||
        Math.abs(lng) > 180
      )
        throw new Error("Invalid route");
      return [lat, lng];
    }),
    metres: Math.round(route.distance),
    minutes: Math.ceil(route.duration / 60),
  };
}
