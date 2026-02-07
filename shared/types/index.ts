export type Source = "civitai" | "huggingface" | "manual";

export interface ModelVersionFile {
  name: string;
  size: number;
  downloadUrl: string;
  primary?: boolean;
  format?: string;
}

export interface ModelVersion {
  id: string;
  name: string;
  files: ModelVersionFile[];
  description?: string;
  createdAt?: string;
}

export interface ModelCard {
  id: string;
  source: Source;
  name: string;
  author?: string;
  baseModel?: string;
  stats?: { downloads?: number; likes?: number };
  tags?: string[];
  thumbnailUrl?: string;
  detailUrl?: string;
  versions?: ModelVersion[];
}

export interface LocalModelFile {
  name: string;
  path: string;
  size: number;
}

export interface LocalModel {
  id: string;
  source: Source;
  name: string;
  version?: string | null;
  files: LocalModelFile[];
  tags?: string[];
  metadata_path?: string | null;
}

export interface GenerationParams {
  prompt: string;
  negative: string;
  width: number;
  height: number;
  steps: number;
  cfg: number;
  seed: number;
  batch: number;
  format: "png" | "jpg";
  model_path: string;
}

export interface GenerationImage {
  path: string;
  seed: number;
  format: string;
  metadata: Record<string, unknown>;
}

export interface GenerationResponse {
  used_seed: number;
  width: number;
  height: number;
  images: GenerationImage[];
}

export interface DownloadJob {
  id: string;
  url: string;
  destination: string;
  status: "queued" | "downloading" | "completed" | "failed" | "cancelled";
  progress: number;
  downloaded_bytes: number;
  total_bytes?: number | null;
  created_at: string | Date;
  updated_at: string | Date;
  error?: string | null;
  source: Source;
  model_id?: string | null;
  model_name?: string | null;
  version?: string | null;
  filename?: string | null;
}
