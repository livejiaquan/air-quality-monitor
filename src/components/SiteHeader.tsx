import { Moon, RotateCw, Sun } from 'lucide-react';
import { getFreshnessTier, type AqiDataset } from '../lib/aqi';
import { formatAge, formatPublishLabel } from '../lib/format';
import { Chip } from './Chip';

type SiteHeaderProps = {
  dataset?: AqiDataset;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
};

export function SiteHeader({ dataset, theme, onToggleTheme, onRefresh, isRefreshing = false }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:h-20 sm:px-12">
        {/* Brand mark + wordmark. */}
        <a href="./" className="flex h-11 shrink-0 items-center gap-[10px]" aria-label="台灣空氣品質 首頁">
          <img src={`${import.meta.env.BASE_URL}brand/mark.svg`} alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
          <span className="leading-tight">
            <span className="block whitespace-nowrap text-base font-semibold tracking-[-0.01em]">台灣空氣品質</span>
            <span className="hidden truncate text-xs font-medium text-muted min-[400px]:block">環境部即時 AQI</span>
          </span>
        </a>
        <div className="-mr-2 ml-auto flex min-w-0 items-center gap-1">
          {dataset && <FreshnessPill dataset={dataset} />}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label={isRefreshing ? '正在重新讀取資料' : '重新讀取資料'}
              title="重新讀取資料"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-control text-muted transition hover:bg-sunken hover:text-ink disabled:cursor-wait"
            >
              <RotateCw aria-hidden="true" className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? '切換為淺色模式' : '切換為深色模式'}
            title={theme === 'dark' ? '淺色模式' : '深色模式'}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-control text-muted transition hover:bg-sunken hover:text-ink"
          >
            {theme === 'dark' ? <Sun aria-hidden="true" className="h-5 w-5" /> : <Moon aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}

function FreshnessPill({ dataset }: { dataset: AqiDataset }) {
  const { summary } = dataset;
  const official = dataset.source.kind === 'official-cache';
  // Tier of the newest station reading, computed against the browser clock.
  const tier = official ? getFreshnessTier(summary.hoursSinceUpdate) : 'unusable';
  const fresh = tier === 'live';
  // Short on purpose: the full publish time lives in the hero's time line.
  const label = !official ? '展示資料' : formatAge(summary.hoursSinceUpdate);

  return (
    <Chip tone={fresh ? 'neutral' : 'warn'} dot={fresh ? 'accent' : 'warn'} className="max-[379px]:w-6 max-[379px]:justify-center max-[379px]:px-0" title={`資料時間 ${formatPublishLabel(summary.newestPublishTimeISO)} · ${formatAge(summary.hoursSinceUpdate)}`}>
      {/* Under 380px only the status dot stays visible so both 44px buttons keep their size. */}
      <span className="tabular max-[379px]:sr-only">{label}</span>
    </Chip>
  );
}
