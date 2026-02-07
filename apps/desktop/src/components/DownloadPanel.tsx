import type { DownloadJob } from "@shared/index";

interface Props {
  jobs: DownloadJob[];
  onCancel: (id: string) => void;
}

export function DownloadPanel({ jobs, onCancel }: Props) {
  const sorted = [...jobs].sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
  return (
    <div className="panel">
      <div className="section-title">
        <h3 style={{ margin: 0 }}>Downloads</h3>
        <span style={{ color: "var(--muted)", fontSize: 13 }}>{jobs.length} jobs</span>
      </div>
      <div className="download-list">
        {sorted.map((job) => {
          const pct = Math.round((job.progress || 0) * 100);
          return (
            <div key={job.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{job.model_name || job.filename}</div>
                  <div style={{ color: "var(--muted)", fontSize: 12 }}>
                    {job.status} · {job.source}
                  </div>
                </div>
                {job.status === "downloading" ? (
                  <button className="button secondary" onClick={() => onCancel(job.id)}>
                    Cancel
                  </button>
                ) : null}
              </div>
              <div className="progress-bar" style={{ marginTop: 8 }}>
                <span style={{ width: `${pct}%` }} />
              </div>
              <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>
                {(job.downloaded_bytes / (1024 * 1024)).toFixed(1)} /
                {job.total_bytes ? ` ${(job.total_bytes / (1024 * 1024)).toFixed(1)}` : "?"} MB
              </div>
              {job.error ? <div style={{ color: "#f87171", fontSize: 12 }}>{job.error}</div> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
