import type { ModelCard, ModelVersion } from "@shared/index";

export type SortOption = "popular" | "downloads" | "likes" | "trending";

export interface Provider {
  id: "civitai" | "huggingface";
  label: string;
  searchModels: (query: string, sort: SortOption, page: number) => Promise<ModelCard[]>;
  getModelDetails: (id: string) => Promise<ModelCard | null>;
  downloadModelFile: (opts: {
    model: ModelCard;
    version?: ModelVersion;
    fileUrl: string;
    filename: string;
  }) => Promise<void>;
}
