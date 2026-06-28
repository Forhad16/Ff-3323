import Constants from "expo-constants";
import { getToken } from "./auth";

const baseUrl: string =
  Constants.expoConfig?.extra?.apiUrl ?? process.env.EXPO_PUBLIC_API_URL ?? "";

export async function fetchApi<T = any>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const token = getToken();
  const url = `${baseUrl.replace(/\/$/, "")}/api${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}
