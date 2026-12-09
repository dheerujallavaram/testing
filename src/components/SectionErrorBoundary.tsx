import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface SectionErrorBoundaryProps {
  children: React.ReactNode;
  sectionLabel?: string;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

const CHUNK_RELOAD_KEY = 'tj_chunk_auto_reload_ts';

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('ChunkLoadError') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('Expected a JavaScript')
  );
}

function clearCachesAndReload(): void {
  if (typeof window === 'undefined') return;
  const cacheStorage = (window as Window & { caches?: CacheStorage }).caches;
  if (cacheStorage) {
    cacheStorage
      .keys()
      .then((keys) => Promise.all(keys.map((k) => cacheStorage.delete(k))))
      .catch(() => {})
      .finally(() => window.location.reload());
  } else {
    window.location.reload();
  }
}

export function triggerSafeChunkReloadOnce(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastTs = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    const now = Date.now();
    // Only auto-reload once within a 30-second window to prevent infinite reload loops
    if (now - lastTs > 30000) {
      window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
      clearCachesAndReload();
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): SectionErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error(`[SectionErrorBoundary:${this.props.sectionLabel || 'Section'}]`, error, info);
    if (isChunkLoadError(error)) {
      triggerSafeChunkReloadOnce();
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleHardReload = () => {
    clearCachesAndReload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-3xl bg-[#FAF5EA] border-2 border-[#C99634] p-6 sm:p-8 text-center space-y-4 shadow-md my-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#3B0A0C] text-[#F5C451] mx-auto">
            <AlertTriangle size={24} />
          </div>
          <div className="space-y-1.5 max-w-xl mx-auto">
            <h3 className="text-lg sm:text-xl font-extrabold text-[#3B0A0C]">
              {this.props.sectionLabel
                ? `${this.props.sectionLabel} లోడ్ చేయడంలో చిన్న అంతరాయం కలిగింది`
                : 'పేజీ లోడ్ చేయడంలో చిన్న అంతరాయం కలిగింది'}
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E]">
              నెట్‌వర్క్ లేదా బ్రౌజర్ క్యాష్ వల్ల ఈ విభాగం లోడ్ కాలేదు. క్రింది బటన్ నొక్కితే వెంటనే మళ్ళీ లోడ్ అవుతుంది.
            </p>
            {this.state.errorMessage && (
              <p className="text-[11px] font-mono text-[#7C2D12] bg-white/80 border border-[#DFC798] rounded-xl px-3 py-1.5 break-all">
                {this.state.errorMessage}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#007a52] hover:bg-[#006443] text-white font-extrabold text-sm cursor-pointer shadow-sm"
            >
              <RefreshCw size={16} />
              <span>మళ్ళీ ప్రయత్నించండి (Retry)</span>
            </button>
            <button
              type="button"
              onClick={this.handleHardReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B0A0C] hover:bg-[#5A1408] text-[#F5C451] font-extrabold text-sm cursor-pointer shadow-sm"
            >
              <RefreshCw size={16} />
              <span>ఫ్రెష్ రీలోడ్ (Clear Cache &amp; Reload)</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
