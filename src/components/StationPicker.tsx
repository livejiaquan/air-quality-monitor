import { MapPin, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { AqiStationRecord } from '../lib/aqi';
import { AQI_SWATCHES } from '../lib/palette';
import { getQuickPickStations } from '../lib/stationSelection';

type StationPickerProps = {
  stations: AqiStationRecord[];
  selected: AqiStationRecord | null;
  onSelect: (station: AqiStationRecord | null) => void;
  canShowCurrent: boolean;
};

const MAX_SUGGESTIONS = 8;

export function StationPicker({ stations, selected, onSelect, canShowCurrent }: StationPickerProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const matches = useMemo(() => {
    const keyword = query.trim().replace(/台/g, '臺');
    const sorted = [...stations].sort((a, b) => a.county.localeCompare(b.county, 'zh-Hant') || a.stationName.localeCompare(b.stationName, 'zh-Hant'));
    if (!keyword) return sorted.slice(0, MAX_SUGGESTIONS);
    return sorted
      .filter((station) => `${station.stationName}${station.county}`.replace(/台/g, '臺').includes(keyword))
      .slice(0, MAX_SUGGESTIONS);
  }, [query, stations]);

  const choose = (station: AqiStationRecord) => {
    onSelect(station);
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(matches.length - 1, index + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === 'Enter' && open && matches[active]) {
      event.preventDefault();
      choose(matches[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">
        搜尋測站或縣市
      </label>
      <div className="flex h-12 items-center gap-2 rounded-control border border-line bg-surface px-4 shadow-sm transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
        <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-faint" />
        <input
          ref={inputRef}
          id={`${listId}-input`}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${listId}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${listId}-${matches[active].siteId}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          placeholder={selected ? `目前：${selected.stationName}，輸入以更換` : '搜尋站名或縣市'}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-faint focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {selected && (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-control text-faint transition hover:bg-sunken hover:text-ink"
            aria-label="清除所選測站"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </div>
      {open && (
        <ul
          id={`${listId}-list`}
          role="listbox"
          aria-label="符合的測站"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-[1100] max-h-80 overflow-auto rounded-control border border-line bg-surface p-2 shadow-card"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-3 text-base text-muted">找不到「{query}」，試試其他站名或縣市。</li>
          ) : (
            matches.map((station, index) => {
              const live = canShowCurrent && !station.isStale;
              const swatch = AQI_SWATCHES[live ? station.categoryId : 'unknown'];
              return (
                <li
                  key={station.siteId}
                  id={`${listId}-${station.siteId}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(station)}
                  onMouseEnter={() => setActive(index)}
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${index === active ? 'bg-sunken' : ''}`}
                >
                  <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-faint" />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="text-base font-semibold">{station.stationName}</span>
                    <span className="ml-2 text-sm text-muted">{station.county}</span>
                  </span>
                  <span
                    className="tabular min-w-[2.5rem] rounded-lg px-2 py-1 text-center text-sm font-bold"
                    style={{ background: swatch.fill, color: swatch.ink }}
                  >
                    {station.aqi}
                  </span>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

type QuickPicksProps = {
  stations: AqiStationRecord[];
  /** The station the page is showing, marked as current in the row. */
  selectedId: string | null;
  onSelect: (station: AqiStationRecord) => void;
  canShowCurrent: boolean;
};

/**
 * One-tap shortcuts to the major-city stations, right under the search field.
 * A single swipeable row on phones; the right edge fades while more chips are off-screen.
 */
export function QuickPicks({ stations, selectedId, onSelect, canShowCurrent }: QuickPicksProps) {
  const picks = getQuickPickStations(stations);
  const rowRef = useRef<HTMLUListElement>(null);
  const [moreToRight, setMoreToRight] = useState(true);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () => setMoreToRight(row.scrollLeft + row.clientWidth < row.scrollWidth - 4);
    update();
    row.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      row.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [picks.length]);

  if (picks.length === 0) return null;

  return (
    <div role="group" aria-label="主要城市測站">
      <ul
        ref={rowRef}
        className={`-mx-4 -my-1.5 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden ${
          moreToRight ? '[mask-image:linear-gradient(to_right,#000_calc(100%-40px),transparent)]' : ''
        }`}
      >
        {picks.map((station) => {
          const live = canShowCurrent && !station.isStale;
          const swatch = AQI_SWATCHES[live ? station.categoryId : 'unknown'];
          const current = station.siteId === selectedId;
          const shortCounty = station.county.replace(/[市縣]$/, '');
          return (
            <li key={station.siteId} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(station)}
                aria-current={current ? 'true' : undefined}
                className={`inline-flex h-11 items-center gap-2 rounded-full text-sm font-medium transition ${
                  // Selected = one 2px accent border on a tinted fill (padding trimmed by 1px so the chip doesn't shift);
                  // keyboard focus keeps the site-wide outline, so the two stay distinguishable.
                  current ? 'border-2 border-accent bg-accent/10 pl-[11px] pr-[3px] text-ink' : 'border border-line bg-surface pl-3 pr-1 hover:border-faint hover:bg-sunken'
                }`}
                aria-label={`${shortCounty}·${station.stationName} ${station.aqi}，AQI ${live ? station.category.label : '超過 24 小時'}`}
              >
                {shortCounty}·{station.stationName}
                <span className="tabular min-w-[2.5rem] rounded-full px-2 py-1 text-center text-sm font-bold" style={{ background: swatch.fill, color: swatch.ink }}>
                  {station.aqi}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
