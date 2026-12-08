// Two thumbs on one track: a low and a high value.
export function RangeSlider({ min, max, value, onChange, label }) {
  const [lo, hi] = value;
  const pct = (v) => ((v - min) / (max - min)) * 100;
  return (
    <div className="range" style={{ "--lo": `${pct(lo)}%`, "--hi": `${pct(hi)}%` }}>
      <div className="range-track" aria-hidden="true">
        <i />
      </div>
      <input type="range" min={min} max={max} value={lo} aria-label={`${label} from`} onChange={(e) => onChange([Math.min(+e.target.value, hi), hi])} />
      <input type="range" min={min} max={max} value={hi} aria-label={`${label} to`} onChange={(e) => onChange([lo, Math.max(+e.target.value, lo)])} />
    </div>
  );
}
