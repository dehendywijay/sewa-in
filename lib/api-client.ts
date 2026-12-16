export class ClientApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string> = {}) { super(message); }
}

export async function requestApi<T>(url: string, method = "GET", payload?: unknown, signal?: AbortSignal): Promise<T> {
  const form = payload instanceof FormData;
  const response = await fetch(url, {
    method, cache: "no-store", signal,
    ...(method !== "GET" && (form ? { body: payload } : {
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload ?? {}),
    })),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ClientApiError(data?.error ?? "Layanan sedang tidak tersedia. Coba lagi nanti.", response.status, data?.fields);
  }
  return data as T;
}

export function apiMessage(error: unknown) {
  return error instanceof ClientApiError ? error.message : "Layanan sedang tidak tersedia. Coba lagi nanti.";
}
