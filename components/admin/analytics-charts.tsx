'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface MonthlyPoint {
  month: string;
  revenueRupees: number;
  orderCount: number;
}

export interface StoreRevenuePoint {
  name: string;
  revenueRupees: number;
  orders: number;
}

function formatInrCompact(value: number): string {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `₹${value}`;
}

export function AdminAnalyticsCharts({
  monthly,
  topStores,
}: {
  monthly: MonthlyPoint[];
  topStores: StoreRevenuePoint[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid gap-3 rounded-card border border-line bg-card p-5 shadow-xs">
        <div>
          <h2 className="font-display text-xl text-burgundy">Monthly captured revenue</h2>
          <p className="text-xs text-ink-muted">Online payments captured across all stores (INR)</p>
        </div>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthly} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="zentroBurgundyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6A0D2A" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#6A0D2A" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD3" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5B4D52' }} />
              <YAxis tickFormatter={formatInrCompact} tick={{ fontSize: 11, fill: '#5B4D52' }} width={56} />
              <Tooltip
                formatter={(value) => [`₹${Number(value ?? 0).toLocaleString('en-IN')}`, 'Captured']}
                contentStyle={{
                  backgroundColor: '#FFF4E6',
                  borderColor: '#D4AF37',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="revenueRupees"
                stroke="#6A0D2A"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#zentroBurgundyGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-3 rounded-card border border-line bg-card p-5 shadow-xs">
        <div>
          <h2 className="font-display text-xl text-burgundy">Top performing stores</h2>
          <p className="text-xs text-ink-muted">6-month online payment volume by store</p>
        </div>
        {topStores.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-control bg-cream/40 text-sm text-ink-muted">
            No captured payments in this period.
          </div>
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topStores} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD3" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5B4D52' }} />
                <YAxis tickFormatter={formatInrCompact} tick={{ fontSize: 11, fill: '#5B4D52' }} width={56} />
                <Tooltip
                  formatter={(value) => [`₹${Number(value ?? 0).toLocaleString('en-IN')}`, 'Revenue']}
                  contentStyle={{
                    backgroundColor: '#FFF4E6',
                    borderColor: '#D4AF37',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenueRupees" fill="#6A0D2A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
