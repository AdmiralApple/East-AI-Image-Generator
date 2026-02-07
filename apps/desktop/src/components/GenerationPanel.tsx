import React, { useEffect, useMemo, useState } from "react";
import type { GenerationParams, GenerationImage, LocalModel } from "@shared/index";
import { convertFileSrc } from "@tauri-apps/api/core";

interface Props {
  localModels: LocalModel[];
  onGenerate: (params: GenerationParams) => Promise<void>;
  gallery: GenerationImage[];
  generating: boolean;
}

const defaults: Omit<GenerationParams, "model_path"> = {
  prompt: "A dramatic cyberpunk skyline at sunset, rain-soaked streets",
  negative: "blurry, low quality",
  width: 1024,
  height: 1024,
  steps: 30,
  cfg: 6.5,
  seed: -1,
  batch: 1,
  format: "png",
};

function fileSrc(path: string) {
  try {
    return convertFileSrc(path);
  } catch (e) {
    return path;
  }
}

export function GenerationPanel({ localModels, onGenerate, gallery, generating }: Props) {
  const defaultModelPath = useMemo(() => localModels[0]?.files?.[0]?.path ?? "", [localModels]);
  const [params, setParams] = useState<GenerationParams>({ ...defaults, model_path: defaultModelPath });

  useEffect(() => {
    if (!params.model_path && defaultModelPath) {
      setParams((p) => ({ ...p, model_path: defaultModelPath }));
    }
  }, [defaultModelPath, params.model_path]);

  const update = (key: keyof GenerationParams, value: any) => {
    setParams((p) => ({ ...p, [key]: value }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!params.model_path) {
      alert("Select a local model file");
      return;
    }
    await onGenerate(params);
  };

  return (
    <div className="panel">
      <div className="section-title">
        <h3 style={{ margin: 0 }}>Generate</h3>
        <span style={{ color: "var(--muted)", fontSize: 13 }}>Local SDXL</span>
      </div>
      <form onSubmit={submit} className="form-grid">
        <label style={{ gridColumn: "1 / -1" }}>
          Prompt
          <textarea
            rows={3}
            value={params.prompt}
            onChange={(e) => update("prompt", e.target.value)}
            required
          />
        </label>
        <label style={{ gridColumn: "1 / -1" }}>
          Negative prompt
          <textarea
            rows={2}
            value={params.negative}
            onChange={(e) => update("negative", e.target.value)}
          />
        </label>
        <label>
          Width
          <input type="number" value={params.width} onChange={(e) => update("width", Number(e.target.value))} />
        </label>
        <label>
          Height
          <input type="number" value={params.height} onChange={(e) => update("height", Number(e.target.value))} />
        </label>
        <label>
          Steps
          <input type="number" value={params.steps} onChange={(e) => update("steps", Number(e.target.value))} />
        </label>
        <label>
          CFG
          <input type="number" step="0.1" value={params.cfg} onChange={(e) => update("cfg", Number(e.target.value))} />
        </label>
        <label>
          Seed (-1 random)
          <input type="number" value={params.seed} onChange={(e) => update("seed", Number(e.target.value))} />
        </label>
        <label>
          Batch
          <input type="number" value={params.batch} onChange={(e) => update("batch", Number(e.target.value))} />
        </label>
        <label>
          Format
          <select value={params.format} onChange={(e) => update("format", e.target.value)}>
            <option value="png">png</option>
            <option value="jpg">jpg</option>
          </select>
        </label>
        <label style={{ gridColumn: "1 / -1" }}>
          Model file
          <select value={params.model_path} onChange={(e) => update("model_path", e.target.value)}>
            <option value="">Select downloaded model</option>
            {localModels.flatMap((m) =>
              m.files.map((f) => (
                <option key={f.path} value={f.path}>
                  {m.name} / {m.version ?? ""} – {f.name}
                </option>
              ))
            )}
          </select>
        </label>
        <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
          <button className="button" type="submit" disabled={generating}>
            {generating ? "Generating..." : "Generate"}
          </button>
        </div>
      </form>

      <h4>Recent outputs</h4>
      <div className="gallery">
        {gallery.map((img) => (
          <div key={img.path}>
            <img src={fileSrc(img.path)} alt="output" />
            <div style={{ color: "var(--muted)", fontSize: 12 }}>{img.seed}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
