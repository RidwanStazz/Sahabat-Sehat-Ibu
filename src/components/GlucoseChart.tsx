import { GlucoseRecord } from '../types/health';
import { CATEGORY_LABELS, evaluateGlucose } from '../utils/healthLogic';

interface GlucoseChartProps {
  records: GlucoseRecord[];
}

export function GlucoseChart({ records }: GlucoseChartProps) {
  const ordered = [...records]
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    .slice(-10);

  if (ordered.length === 0) {
    return (
      <div className="rounded-2xl bg-[#F7F9FC] p-6 text-center text-slate-600">
        Belum ada data gula darah untuk ditampilkan pada grafik.
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padLeft = 44;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minY = Math.min(60, ...ordered.map((r) => r.value - 15));
  const maxY = Math.max(220, ...ordered.map((r) => r.value + 20));
  const ySpan = Math.max(1, maxY - minY);

  const getX = (idx: number) =>
    ordered.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (ordered.length - 1)) * plotW;
  const getY = (val: number) => padTop + plotH - ((val - minY) / ySpan) * plotH;

  const normalBandTop = getY(140);
  const normalBandBottom = getY(70);

  const pathD = ordered
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(r.value).toFixed(1)}`)
    .join(' ');

  const ticks = [70, 125, 180, 240].filter((t) => t >= minY && t <= maxY);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto min-w-[300px]"
        role="img"
        aria-label="Grafik tren gula darah terbaru"
      >
        {/* Reference normal target band */}
        <rect
          x={padLeft}
          y={normalBandTop}
          width={plotW}
          height={Math.max(4, normalBandBottom - normalBandTop)}
          fill="#CCFBF1"
          opacity={0.45}
          rx={6}
        />

        {/* Horizontal gridlines */}
        {ticks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#CBD5E1"
                strokeDasharray="4 4"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize={12}
                fill="#475569"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Trend line */}
        {ordered.length > 1 && (
          <path
            d={pathD}
            fill="none"
            stroke="#0F766E"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Data points */}
        {ordered.map((r, i) => {
          const ev = evaluateGlucose(r.value, r.category);
          const x = getX(i);
          const y = getY(r.value);
          const d = new Date(r.timestamp);
          const dayLabel = `${d.getDate()}/${d.getMonth() + 1}`;
          return (
            <g key={r.id}>
              <circle cx={x} cy={y} r={8} fill="#FFFFFF" stroke={ev.accentHex} strokeWidth={3.5} />
              <title>
                {r.value} mg/dL · {CATEGORY_LABELS[r.category]} · {ev.shortLabel}
              </title>
              <text
                x={x}
                y={y - 14}
                textAnchor="middle"
                fontSize={12}
                fontWeight={700}
                fill={ev.accentHex}
                stroke="#FFFFFF"
                strokeWidth={4}
                paintOrder="stroke"
                fontFamily="JetBrains Mono, monospace"
              >
                {r.value}
              </text>
              <text
                x={x}
                y={height - 12}
                textAnchor="middle"
                fontSize={11}
                fill="#475569"
                fontFamily="JetBrains Mono, monospace"
              >
                {dayLabel}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
        <span>Area hijau muda: target aman (70–140 mg/dL)</span>
        <span className="font-semibold text-teal-800">Hijau: Normal</span>
        <span className="font-semibold text-amber-800">Kuning: Waspada</span>
        <span className="font-semibold text-red-800">Merah: Perlu Perhatian</span>
      </div>
    </div>
  );
}
