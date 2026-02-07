import type { ModelCard } from "@shared/index";

interface Props {
  model: ModelCard;
  onSelect: (model: ModelCard) => void;
}

export function ModelCardView({ model, onSelect }: Props) {
  return (
    <div className="model-card" onClick={() => onSelect(model)}>
      {model.thumbnailUrl ? (
        <img
          src={model.thumbnailUrl}
          alt={model.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      ) : (
        <div
          style={{
            height: 140,
            background: "linear-gradient(135deg, rgba(34,211,238,.2), rgba(168,85,247,.2))",
            borderRadius: 8,
          }}
        />
      )}
      <div className="badge">{model.source}</div>
      <div style={{ fontWeight: 700 }}>{model.name}</div>
      <div style={{ color: "var(--muted)", fontSize: 13 }}>{model.author || "Unknown author"}</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 12, color: "var(--muted)" }}>
        {model.stats?.downloads ? <span>⬇ {model.stats.downloads.toLocaleString()}</span> : null}
        {model.stats?.likes ? <span>❤ {model.stats.likes.toLocaleString()}</span> : null}
      </div>
      {model.tags && model.tags.length ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 12 }}>
          {model.tags.slice(0, 3).map((t) => (
            <span key={t} className="badge">
              {t}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
