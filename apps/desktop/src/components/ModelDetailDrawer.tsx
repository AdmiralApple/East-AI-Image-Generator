import type { ModelCard, ModelVersion, ModelVersionFile } from "@shared/index";

interface Props {
  model: ModelCard;
  onClose: () => void;
  onDownload: (version: ModelVersion, file: ModelVersionFile) => void;
}

export function ModelDetailDrawer({ model, onClose, onDownload }: Props) {
  return (
    <div className="drawer">
      <button className="drawer-close" onClick={onClose} aria-label="Close">
        ×
      </button>
      <h3>{model.name}</h3>
      <p style={{ color: "var(--muted)" }}>{model.author}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {model.stats?.downloads ? <span className="badge">⬇ {model.stats.downloads.toLocaleString()} downloads</span> : null}
        {model.stats?.likes ? <span className="badge">❤ {model.stats.likes.toLocaleString()} likes</span> : null}
        {model.baseModel ? <span className="badge">Base: {model.baseModel}</span> : null}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {model.tags?.slice(0, 8).map((tag) => (
          <span key={tag} className="badge">
            {tag}
          </span>
        ))}
      </div>

      {model.versions?.map((version) => (
        <div key={version.id} className="panel" style={{ padding: 12, marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <strong>{version.name}</strong>
            {version.createdAt ? <span style={{ color: "var(--muted)", fontSize: 12 }}>{new Date(version.createdAt).toLocaleDateString()}</span> : null}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {version.files?.map((file) => (
              <div key={file.name} style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
                <div>
                  <div>{file.name}</div>
                  <div style={{ color: "var(--muted)", fontSize: 12 }}>{(file.size / (1024 * 1024)).toFixed(1)} MB</div>
                </div>
                <button className="button" onClick={() => onDownload(version, file)}>
                  Download
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
