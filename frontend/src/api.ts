import type { ApiResponse } from "../../shared/types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export async function postApi(
  path: string,
  body: Record<string, string>
): Promise<{ response: Response; data: ApiResponse | null }> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => null)) as ApiResponse | null;
  return { response, data };
}

export function responseMessage(
  data: ApiResponse | null,
  response: Response
): string {
  if (data && typeof data.message === "string") {
    return data.message;
  }
  return `The server returned an unexpected response (HTTP ${response.status}).`;
}
