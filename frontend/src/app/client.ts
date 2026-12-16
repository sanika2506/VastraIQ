export type User = { id: string; email: string; role: "customer" | "tailor" };
export type T = (en: string, hi: string, mr: string) => string;
export async function api(
  path: string,
  data?: object,
  method = data ? "POST" : "GET",
) {
  const res = await fetch("/api/v1/" + path, {
    method,
    headers: { "X-Silai": "1", "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
