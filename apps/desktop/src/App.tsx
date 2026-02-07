import { useEffect, useMemo, useState } from "react";
import type { DownloadJob, GenerationImage, GenerationResponse, LocalModel, ModelCard, ModelVersion, ModelVersionFile } from "@shared/index";
import { backend } from "./api/backend";
import { DownloadPanel } from "./components/DownloadPanel";
import { GenerationPanel } from "./components/GenerationPanel";
import { ModelCardView } from "./components/ModelCard";
import { ModelDetailDrawer } from "./components/ModelDetailDrawer";
import { useDebounce } from "./hooks/useDebounce";
import { providers } from "./providers";
import type { Provider, SortOption } from "./providers/types";

const tabs: { id: "all" | "civitai" | "huggingface"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "civitai", label: "Civitai" },
  { id: "huggingface", label: "Hugging Face" },
];

const sortOptions: { id: SortOption; label: string }[] = [
  { id: "popular", label: "Popular" },
  { id: "downloads", label: "Downloads" },
  { id: "likes", label: "Likes" },
  { id: "trending", label: "Trending" },
];

function providerById(id: "civitai" | "huggingface"): Provider {
  const provider = providers.find((p) => p.id === id);
  if (!provider) throw new Error("Provider not found");
  return provider;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"all" | "civitai" | "huggingface">("all");
  const [sort, setSort] = useState<SortOption>("popular");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 400);
  const [results, setResults] = useState<ModelCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ModelCard | null>(null);
  const [downloads, setDownloads] = useState<DownloadJob[]>([]);
  const [localModels, setLocalModels] = useState<LocalModel[]>([]);
  const [gallery, setGallery] = useState<GenerationImage[]>([]);
  const [generating, setGenerating] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [civitaiToken, setCivitaiToken] = useState(() => localStorage.getItem("civitai_token") ?? "");

  useEffect(() => {
    refreshLocalModels();
    const interval = setInterval(() => {
      refreshDownloads();
      refreshLocalModels();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    search();
  }, [debouncedQuery, activeTab, sort]);

  async function search() {
    setLoading(true);
    setError(null);
    try {
      const activeProviders = activeTab === "all" ? providers : [providerById(activeTab)];
      const res = await Promise.all(
        activeProviders.map((p) => p.searchModels(debouncedQuery, sort, 1))
      );
      setResults(res.flat());
    } catch (e: any) {
      setError(e.message || "Search failed");
    } finally {
      setLoading(false);
    }
  }

  async function refreshDownloads() {
    try {
      const jobs = await backend.downloads();
      setDownloads(jobs);
    } catch (e) {
      // ignore background errors
    }
  }

  async function refreshLocalModels() {
    try {
      const models = await backend.localModels();
      setLocalModels(models);
    } catch (e) {
      // ignore background errors
    }
  }

  async function handleSelect(model: ModelCard) {
    setSelected(model);
    if (model.versions && model.versions.length) return;
    const provider = providerById(model.source as any);
    const detailed = await provider.getModelDetails(model.id);
    if (detailed) {
      setSelected(detailed);
      setResults((prev) => prev.map((m) => (m.id === detailed.id && m.source === detailed.source ? detailed : m)));
    }
  }

  async function handleDownload(version: ModelVersion, file: ModelVersionFile) {
    if (!selected) return;
    const provider = providerById(selected.source as any);
    await provider.downloadModelFile({ model: selected, version, fileUrl: file.downloadUrl, filename: file.name });
    refreshDownloads();
  }

  async function handleGenerate(params: any) {
    setGenerating(true);
    try {
      const res: GenerationResponse = await backend.generate(params);
      setGallery((prev) => [...res.images, ...prev].slice(0, 12));
    } catch (e: any) {
      alert(e.message || "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  function saveSettings() {
    localStorage.setItem("civitai_token", civitaiToken.trim());
    setShowSettings(false);
  }

  const infoText = useMemo(() => {
    if (loading) return "Loading models...";
    if (error) return error;
    if (!results.length) return "No models yet. Try a different query.";
    return null;
  }, [loading, error, results.length]);

  return (
    <div className="app-shell">
      <div className="topbar">
        <div className="logo">LocalAI</div>
        <div className="tabs">
          {tabs.map((t) => (
            <button key={t.id} className={`tab ${t.id === activeTab ? "active" : ""}`} onClick={() => setActiveTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value as SortOption)}>
            {sortOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <button className="button secondary" onClick={() => setShowSettings((s) => !s)}>
            Settings
          </button>
        </div>
      </div>

      <div className="layout">
        <div>
          <div className="panel" style={{ marginBottom: 12 }}>
            <div className="search-row">
              <input
                className="search-input"
                placeholder="Search models..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button className="button" onClick={search} disabled={loading}>
                {loading ? "Searching" : "Search"}
              </button>
            </div>
          </div>

          {infoText ? <div className="panel">{infoText}</div> : null}

          <div className="model-grid">
            {results.map((model) => (
              <ModelCardView key={`${model.source}-${model.id}`} model={model} onSelect={handleSelect} />
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <GenerationPanel localModels={localModels} onGenerate={handleGenerate} gallery={gallery} generating={generating} />
          <DownloadPanel jobs={downloads} onCancel={async (id) => { await backend.cancelDownload(id); refreshDownloads(); }} />
        </div>
      </div>

      {selected ? (
        <ModelDetailDrawer
          model={selected}
          onClose={() => setSelected(null)}
          onDownload={(version, file) => handleDownload(version, file)}
        />
      ) : null}

      {showSettings ? (
        <div
          style={{
            position: "fixed",
            top: 80,
            right: 20,
            width: 320,
            background: "var(--panel)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 14,
            boxShadow: "var(--shadow)",
            zIndex: 40,
          }}
        >
          <div className="section-title">
            <h4 style={{ margin: 0 }}>Settings</h4>
            <button className="button secondary" onClick={() => setShowSettings(false)}>
              Close
            </button>
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            Civitai API token (optional)
            <input
              className="input"
              value={civitaiToken}
              onChange={(e) => setCivitaiToken(e.target.value)}
              placeholder="civitai-secret-token"
            />
            <span style={{ color: "var(--muted)", fontSize: 12 }}>
              Stored locally; used for higher rate limits and private downloads.
            </span>
          </label>
          <div style={{ marginTop: 12, display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button className="button secondary" onClick={() => setCivitaiToken("")}>
              Clear
            </button>
            <button className="button" onClick={saveSettings}>
              Save
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
