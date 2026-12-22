import { ArrowDownWideNarrow, ArrowUpNarrowWide, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import type { AqiStationRecord } from '../lib/aqi';
import { formatAge } from '../lib/format';
import { AQI_SCALE, AQI_SWATCHES } from '../lib/palette';

type StationListProps = {
  stations: AqiStationRecord[];
  selectedId: string | null;
  canShowCurrent: boolean;
  onSelect: (station: AqiStationRecord) => void;
};

/** Rows shown before the visitor asks for the whole list. */
const COLLAPSED_ROWS = 8;

export function StationList({ stations, selectedId, canShowCurrent, onSelect }: StationListProps) {
  const [query, setQuery] = useState('');
  const [county, setCounty] = useState('all');
  const [highFirst, setHighFirst] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const counties = useMemo(() => [...new Set(stations.map((station) => station.county))].sort((a, b) => a.localeCompare(b, 'zh-Hant')), [stations]);
  const filtered = useMemo(() => {
    const keyword = query.trim().replace(/台/g, '臺');
    return stations
      .filter((station) => county === 'all' || station.county === county)
      .filter((station) => !keyword || `${station.stationName}${station.county}${station.mainPollutant}`.replace(/台/g, '臺').includes(keyword))
      .sort((a, b) => {
        const aLive = canShowCurrent && !a.isStale;
        const bLive = canShowCurrent && !b.isStale;
        if (aLive !== bLive) return aLive ? -1 : 1;
        return highFirst ? b.aqi - a.aqi : a.aqi - b.aqi;
      });
  }, [canShowCurrent, county, highFirst, query, stations]);

  const isFiltered = filtered.length !== stations.length;
  const canCollapse = filtered.length > COLLAPSED_ROWS;
  const visible = expanded || !canCollapse ? filtered : filtered.slice(0, COLLAPSED_ROWS);
  const countLabel = isFiltered
    ? `符合 ${filtered.length} / ${stations.length} 站${visible.length < filtered.length ? `，顯示前 ${visible.length} 站` : ''}`
    : `顯示 ${visible.length} / ${stations.length} 站`;

  const toggleExpanded = () => {
    const collapsing = expanded;
    setExpanded(!expanded);
    // Collapsing removes the rows above the button; keep the button (and focus) in view.
    if (collapsing) requestAnimationFrame(() => toggleRef.current?.scrollIntoView({ block: 'nearest' }));
  };

  return (
    <div>
      <div className="flex gap-2 border-b border-line p-4">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-control bg-sunken px-3">
          <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-faint" />
          <span className="sr-only">篩選測站</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="篩選站名"
            className="h-full min-w-0 flex-1 bg-transparent text-base placeholder:text-faint focus:outline-none"
          />
        </label>
        <label className="sr-only" htmlFor="list-county">
          縣市
        </label>
        <select
          id="list-county"
          value={county}
          onChange={(event) => setCounty(event.target.value)}
          className="h-11 max-w-[8rem] rounded-control bg-sunken px-2 text-base text-ink"
        >
          <option value="all">全部縣市</option>
          {counties.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setHighFirst((value) => !value)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-control bg-sunken text-muted transition hover:text-ink"
          aria-label={highFirst ? '目前 AQI 由高到低，切換為由低到高' : '目前 AQI 由低到高，切換為由高到低'}
          title={highFirst ? 'AQI 高 → 低' : 'AQI 低 → 高'}
        >
          {highFirst ? <ArrowDownWideNarrow aria-hidden="true" className="h-4 w-4" /> : <ArrowUpNarrowWide aria-hidden="true" className="h-4 w-4" />}
        </button>
      </div>
      <p className="px-4 pb-1 pt-3 text-sm text-faint" aria-live="polite">
        {countLabel}
      </p>
      <ul id={listId} className="px-2 pb-2">
        {visible.map((station) => {
          const live = canShowCurrent && !station.isStale;
          const swatch = AQI_SWATCHES[live ? station.categoryId : 'unknown'];
          const selected = station.siteId === selectedId;
          return (
            <li key={station.siteId}>
              <button
                type="button"
                onClick={() => onSelect(station)}
                aria-current={selected ? 'true' : undefined}
                className={`relative flex w-full items-center gap-3 rounded-control px-2 py-2 text-left transition ${selected ? 'bg-accent/10 ring-1 ring-accent/40' : 'hover:bg-sunken'}`}
              >
                <span
                  className={`tabular grid h-10 w-14 shrink-0 place-items-center rounded-lg text-base font-bold ${live ? '' : 'outline-dashed outline-1 outline-faint'}`}
                  style={live ? { background: swatch.fill, color: swatch.ink } : undefined}
                >
                  <span className={live ? '' : 'text-faint'}>{station.aqi}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">{station.stationName}</span>
                  <span className="block truncate text-base text-muted">
                    {station.county}
                    {live ? ` · ${station.category.label}` : ''}
                  </span>
                </span>
                {!live && <span className="sr-only">超過 24 小時（{formatAge(station.hoursSinceUpdate)}）</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {canCollapse && (
        <div className="px-4 pb-4">
          <button
            ref={toggleRef}
            type="button"
            onClick={toggleExpanded}
            aria-expanded={expanded}
            aria-controls={listId}
            className="flex h-11 w-full scroll-mb-6 scroll-mt-24 items-center justify-center gap-2 rounded-control bg-sunken text-base font-semibold text-ink transition hover:bg-line"
          >
            {expanded ? `收合，只顯示前 ${COLLAPSED_ROWS} 站` : `顯示全部 ${filtered.length} 站`}
            {expanded ? <ChevronUp aria-hidden="true" className="h-4 w-4" /> : <ChevronDown aria-hidden="true" className="h-4 w-4" />}
          </button>
        </div>
      )}
    </div>
  );
}

export function MapLegend({ staleOnly }: { staleOnly: boolean }) {
  // When every reading is over 24 h old the map has no colours, so the colour key is left out.
  return (
    <div className="space-y-3">
      {!staleOnly && (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-muted sm:grid-cols-3" aria-label="AQI 色階圖例">
          {AQI_SCALE.map((band) => (
            <li key={band.id} className="flex items-start gap-2">
              <span className="mt-1.5 h-3 w-3 shrink-0 rounded" style={{ background: AQI_SWATCHES[band.id].fill }} aria-hidden="true" />
              <span className="leading-snug">
                <span className="block font-medium">{band.label}</span>
                <span className="tabular block text-xs text-faint">
                  {band.min}–{band.max}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-xs text-faint ${staleOnly ? '' : 'border-t border-line pt-3'}`}>
        <li className="flex items-center gap-2">
          {/* Same look as a stale map pin: surface fill with a thin grey rim. */}
          <span className="h-3 w-5 rounded-[5px] bg-surface shadow-[inset_0_0_0_1.5px_rgb(var(--faint))]" aria-hidden="true" />
          <span>超過 24 小時</span>
        </li>
        <li className="flex items-center gap-2">
          {/* Matches the map's small dots: filled while readings are current, hollow when every reading is stale. */}
          <span
            className={`h-2.5 w-2.5 rounded-full ${staleOnly ? 'bg-surface shadow-[inset_0_0_0_1.5px_rgb(var(--faint))]' : 'bg-faint'}`}
            aria-hidden="true"
          />
          <span>小圓點：放大可看數字</span>
        </li>
      </ul>
    </div>
  );
}
