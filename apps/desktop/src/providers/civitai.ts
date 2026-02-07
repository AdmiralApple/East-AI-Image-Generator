import type { ModelCard, ModelVersion, ModelVersionFile } from "@shared/index";
import { backend } from "../api/backend";
import type { Provider, SortOption } from "./types";

const CIVITAI_API = "https://civitai.com/api/v1";
const CIVITAI_IMG_HOST = "https://image.civitai.com";

function civitaiSort(sort: SortOption): string {
  switch (sort) {
    case "downloads":
    case "popular":
      return "Most%20Downloaded";
    case "likes":
      return "Highest%20Rated";
    case "trending":
      return "Most%20Liked";
    default:
      return "Most%20Downloaded";
  }
}

function resolveThumbnail(item: any): string | undefined {
  if (item.thumbnailUrl) {
    if (item.thumbnailUrl.startsWith("http")) return item.thumbnailUrl;
    if (item.thumbnailUrl.startsWith("/")) return `${CIVITAI_IMG_HOST}${item.thumbnailUrl}`;
  }
  const firstImage = item.modelVersions?.[0]?.images?.find((img: any) => img.url);
  if (firstImage?.url) {
    return `${firstImage.url}?width=512&height=512&fit=cover`;
  }
  return undefined;
}

function mapVersion(version: any): ModelVersion {
  const files: ModelVersionFile[] = (version.files || []).map((f: any) => ({
    name: f.name,
    size: f.sizeKB ? f.sizeKB * 1024 : 0,
    downloadUrl: f.downloadUrl,
    primary: f.primary,
    format: f.type,
  }));
  return {
    id: String(version.id),
    name: version.name,
    files,
    description: version.description,
    createdAt: version.createdAt,
  };
}

async function searchModels(query: string, sort: SortOption, page: number): Promise<ModelCard[]> {
  const sortParam = civitaiSort(sort);
  const url = `${CIVITAI_API}/models?query=${encodeURIComponent(query || "")}&sort=${sortParam}&page=${page}&perPage=20`;
  const headers: Record<string, string> = {};
  const token = localStorage.getItem("civitai_token");
  if (token) headers["Authorization"] = token;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Civitai search failed: ${res.status}`);
  const data = await res.json();
  return (data.items || []).map((item: any) => ({
    id: String(item.id),
    source: "civitai",
    name: item.name,
    author: item.creator?.username,
    baseModel: item.baseModel,
    stats: { downloads: item.stats?.downloadCount, likes: item.stats?.favoriteCount },
    tags: item.tags || [],
    thumbnailUrl: resolveThumbnail(item),
    detailUrl: `https://civitai.com/models/${item.id}`,
    versions: (item.modelVersions || []).map(mapVersion),
  }));
}

async function getModelDetails(id: string): Promise<ModelCard | null> {
  const headers: Record<string, string> = {};
  const token = localStorage.getItem("civitai_token");
  if (token) headers["Authorization"] = token;
  const res = await fetch(`${CIVITAI_API}/models/${id}`, { headers });
  if (!res.ok) return null;
  const item = await res.json();
  return {
    id: String(item.id),
    source: "civitai",
    name: item.name,
    author: item.creator?.username,
    baseModel: item.baseModel,
    stats: { downloads: item.stats?.downloadCount, likes: item.stats?.favoriteCount },
    tags: item.tags || [],
    thumbnailUrl: resolveThumbnail(item),
    detailUrl: `https://civitai.com/models/${item.id}`,
    versions: (item.modelVersions || []).map(mapVersion),
  };
}

async function downloadModelFile({ model, version, fileUrl, filename }: { model: ModelCard; version?: ModelVersion; fileUrl: string; filename: string; }): Promise<void> {
  await backend.enqueueDownload({
    url: fileUrl,
    source: "civitai",
    model_id: model.id,
    model_name: model.name,
    version: version?.name ?? "v1",
    filename,
  });
}

export const civitaiProvider: Provider = {
  id: "civitai",
  label: "Civitai",
  searchModels,
  getModelDetails,
  downloadModelFile,
};
