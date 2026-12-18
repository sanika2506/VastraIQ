export type Point = { lat: number; lng: number };
export type ShopLocation = {
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  hours?: string | null;
  phone?: string | null;
};

export function shopPoint(shop: ShopLocation): Point | null {
  return typeof shop.latitude === "number" && typeof shop.longitude === "number"
    ? { lat: shop.latitude, lng: shop.longitude }
    : null;
}

export function distanceKm(from: Point, to: Point) {
  const radians = Math.PI / 180;
  const a =
    Math.sin(((to.lat - from.lat) * radians) / 2) ** 2 +
    Math.cos(from.lat * radians) *
      Math.cos(to.lat * radians) *
      Math.sin(((to.lng - from.lng) * radians) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function directions(point: Point, mode = "driving") {
  const params = new URLSearchParams({
    api: "1",
    destination: `${point.lat},${point.lng}`,
    travelmode: mode,
  });
  return `https://www.google.com/maps/dir/?${params}`;
}
