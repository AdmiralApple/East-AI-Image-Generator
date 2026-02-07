import type { GenerationParams, GenerationResponse, DownloadJob, LocalModel } from "@shared/index";

const API_BASE = (import.meta.env.VITE_BACKEND_URL as string | undefined) ?? "http://127.0.0.1:11434";

async function http<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Request failed (${res.status}): ${text}`);
  }
  return res.json() as Promise<T>;
}

export const backend = {
  health: () => http<{ status: string }>("/health"),
  localModels: () => http<LocalModel[]>("/models/local"),
  downloads: () => http<DownloadJob[]>("/downloads"),
  enqueueDownload: (payload: Record<string, unknown>) =>
    http<DownloadJob>("/downloads/enqueue", { method: "POST", body: JSON.stringify(payload) }),
  cancelDownload: (job_id: string) =>
    http<{ status: string }>("/downloads/cancel", { method: "POST", body: JSON.stringify({ job_id }) }),
  generate: (payload: GenerationParams) =>
    http<GenerationResponse>("/generate", { method: "POST", body: JSON.stringify(payload) }),
};
