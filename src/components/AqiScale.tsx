import { AQI_SCALE, AQI_SWATCHES, getScaleSegment } from '../lib/palette';

/**
 * Six equal segments, each with its own upper-bound label, so labels line up with the colour
 * edges. The marker sits inside its own segment, so it is placed by segment + fraction.
 */
export function AqiScale({ aqi }: { aqi: number | null }) {
  const segment = aqi === null ? null : getScaleSegment(aqi);

  return (
    <div>
      <div className="tabular flex gap-1" aria-hidden="true">
        {AQI_SCALE.map((band, index) => (
          <div key={band.id} className="min-w-0 flex-1">
            <div className="relative">
              <div
                className={`h-3 ${index === 0 ? 'rounded-l-full' : ''} ${index === AQI_SCALE.length - 1 ? 'rounded-r-full' : ''} ${aqi === null ? 'border border-faint/50' : ''}`}
                style={aqi === null ? undefined : { background: AQI_SWATCHES[band.id].fill }}
              />
              {segment && segment.index === index && (
                <span
                  className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-surface shadow"
                  style={{ left: `${segment.within * 100}%` }}
                />
              )}
            </div>
            <span className="mt-2 block text-right text-xs text-faint">{band.max}</span>
          </div>
        ))}
      </div>
      <p className="sr-only">AQI 分級：0–50 良好、51–100 普通、101–150 對敏感族群不健康、151–200 對所有族群不健康、201–300 非常不健康、301 以上危害。</p>
    </div>
  );
}
