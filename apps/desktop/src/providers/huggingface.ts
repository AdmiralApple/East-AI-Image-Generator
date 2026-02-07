import type { ModelCard, ModelVersion, ModelVersionFile } from "@shared/index";
import { backend } from "../api/backend";
import type { Provider, SortOption } from "./types";

const HF_API = "https://huggingface.co/api";

function hfSort(sort: SortOption): string {
  switch (sort) {
    case "likes":
      return "likes";
    case "trending":
      return "trending";
    default:
      return "downloads";
  }
}

function resolveThumbnail(item: any): string | undefined {
  const thumb = item.cardData?.thumbnail;
  if (thumb && typeof thumb === "string") {
    if (thumb.startsWith("http")) return thumb;
    if (thumb.startsWith("/")) return `https://huggingface.co${thumb}`;
  }
  const preview = (item.siblings || []).find(
    (s: any) => typeof s.rfilename === "string" && /preview|thumb|thumbnail/i.test(s.rfilename)
  );
  if (preview?.rfilename) {
    return `https://huggingface.co/${item.modelId}/resolve/main/${preview.rfilename}`;
  }
  return "https://huggingface.co/front/assets/huggingface_logo-noborder.svg";
}

function mapFiles(modelId: string, siblings: any[]): ModelVersionFile[] {
  return (siblings || [])
    .filter((s: any) => s.rfilename?.toLowerCase?.().endsWith(".safetensors") || s.rfilename?.toLowerCase?.().endsWith(".bin"))
    .map((s: any) => ({
      name: s.rfilename,
      size: s.size ?? 0,
      downloadUrl: `https://huggingface.co/${modelId}/resolve/main/${s.rfilename}`,
    }));
}

async function searchModels(query: string, sort: SortOption, page: number): Promise<ModelCard[]> {
  const sortKey = hfSort(sort);
  const url = `${HF_API}/models?search=${encodeURIComponent(query || "text-to-image")}&sort=${sortKey}&direction=-1&limit=20&full=1&pipeline_tag=text-to-image`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HF search failed: ${res.status}`);
  const data = await res.json();
  return (data || []).map((item: any) => ({
    id: item._id || item.id,
    source: "huggingface",
    name: item.modelId,
    author: item.author || item.modelId?.split("/")?.[0],
    baseModel: item.tags?.find((t: string) => t.startsWith("base_model:"))?.split(":")?.[1],
    stats: { downloads: item.downloads, likes: item.likes },
    tags: item.tags || [],
    thumbnailUrl: resolveThumbnail(item),
    detailUrl: `https://huggingface.co/${item.modelId}`,
    versions: [
      {
        id: `${item.modelId}:main`,
        name: "main",
        files: mapFiles(item.modelId, item.siblings || []),
      },
    ],
  }));
}

async function getModelDetails(id: string): Promise<ModelCard | null> {
  const res = await fetch(`${HF_API}/models/${id}`);
  if (!res.ok) return null;
  const item = await res.json();
  const files = mapFiles(item.modelId, item.siblings || []);
  const version: ModelVersion = {
    id: `${id}:main`,
    name: "main",
    files,
    description: item.cardData?.description,
  };
  return {
    id,
    source: "huggingface",
    name: item.modelId,
    author: item.author || item.modelId?.split("/")?.[0],
    baseModel: item.tags?.find((t: string) => t.startsWith("base_model:"))?.split(":")?.[1],
    stats: { downloads: item.downloads, likes: item.likes },
    tags: item.tags || [],
    thumbnailUrl: resolveThumbnail(item),
    detailUrl: `https://huggingface.co/${item.modelId}`,
    versions: [version],
  };
}

async function downloadModelFile({ model, version, fileUrl, filename }: { model: ModelCard; version?: ModelVersion; fileUrl: string; filename: string; }): Promise<void> {
  await backend.enqueueDownload({
    url: fileUrl,
    source: "huggingface",
    model_id: model.id,
    model_name: model.name,
    version: version?.name ?? "main",
    filename,
  });
}

export const huggingfaceProvider: Provider = {
  id: "huggingface",
  label: "Hugging Face",
  searchModels,
  getModelDetails,
  downloadModelFile,
};
