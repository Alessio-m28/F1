import { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCredits, formatDate } from '../utils/format';

export interface PricePoint {
  at: number;
  price: number;
}

/**
 * Price history chart.
 *
 * The series is built exclusively from transactions recorded in this browser
 * profile. No smoothing, interpolation or synthetic history is added.
 */
export function PriceChart({ points, color = '#e10600', windowMs }: { points: PricePoint[]; color?: string; windowMs: number | null }) {
  const data = useMemo(
    () => points.map((p) => ({ at: p.at, price: p.price, label: formatDate(p.at, true) })),
    [points],
  );

  if (data.length < 2) {
    return (
      <div className="flex h-[230px] flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.08] bg-black/20 px-6 text-center">
        <p className="text-[12px] font-medium text-white/80">Données insuffisantes</p>
        <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted">
          Aucun historique de prix exploitable sur cette période. Les courbes apparaissent dès que la carte a été
          échangée au moins deux fois sur le marché local.
        </p>
      </div>
    );
  }

  const gradientId = `price-gradient-${color.replace('#', '')}`;

  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 4" vertical={false} />
          <XAxis
            dataKey="at"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(value: number) =>
              windowMs !== null && windowMs <= 90 * 24 * 3600_000
                ? new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
                : new Date(value).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })
            }
            stroke="rgba(255,255,255,0.18)"
            tick={{ fill: '#6f7887', fontSize: 9.5 }}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
          />
          <YAxis
            dataKey="price"
            stroke="rgba(255,255,255,0.18)"
            tick={{ fill: '#6f7887', fontSize: 9.5 }}
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(value: number) => new Intl.NumberFormat('fr-FR', { notation: 'compact' }).format(value)}
          />
          <Tooltip
            cursor={{ stroke: 'rgba(255,255,255,0.18)', strokeDasharray: '3 3' }}
            contentStyle={{
              background: '#0b0d12',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8,
              fontSize: 11,
              color: '#e9ecf1',
            }}
            labelFormatter={(label) => formatDate(Number(label), true)}
            formatter={(value) => [formatCredits(Number(value)), 'Transaction']}
          />
          <Area
            type="stepAfter"
            dataKey="price"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={{ r: 2.4, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 4, fill: '#ffffff', stroke: color, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
