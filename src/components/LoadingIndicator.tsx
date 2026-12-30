import './LoadingIndicator.css';

export function LoadingIndicator({ label = 'Cargando…', compact = false }: { label?: string; compact?: boolean }) {
  return <div className={'ohana-loading' + (compact ? ' ohana-loading-compact' : '')} role="status" aria-live="polite" aria-atomic="true">
    <span className="ohana-loading-mark" aria-hidden="true">
      <svg className="ohana-loading-track" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="2" opacity=".15" />
        <g className="ohana-loading-orbit">
          <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="2.5" strokeDasharray="48 122" strokeLinecap="round" />
          <circle cx="32" cy="5" r="4" fill="currentColor" />
        </g>
      </svg>
      <svg className="ohana-loading-parcel" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 7 9-4 9 4v10l-9 4-9-4Zm0 0 9 4 9-4M12 11v10M7.5 5l9 4" />
      </svg>
    </span>
    <span className="ohana-loading-label">{label}</span>
  </div>;
}
