'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Navbar from '@/components/Navbar';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

interface QualityKPIs {
  totalWeeks: number;
  buildSuccessRate: number;
  lintSuccessRate: number;
  e2eSuccessRate: number;
  avgCoverage: number | null;
  totalCommits: number;
  latest: {
    week: string;
    buildPass: boolean;
    lintPass: boolean;
    e2ePass: boolean;
    coverage: number | null;
    commits: number | null;
    testStatus?: string;
    buildStatus?: string;
  } | null;
}

interface TimeseriesPoint {
  week: string;
  buildPass: number;
  lintPass: number;
  e2ePass: number;
  coverage: number | null;
  commits: number;
  testStatus?: string;
  buildStatus?: string;
}

const API = process.env.NEXT_PUBLIC_API_URL;

export default function QualityDashboardPage() {
  const router = useRouter();
  const [kpis, setKpis] = useState<QualityKPIs | null>(null);
  const [timeseries, setTimeseries] = useState<TimeseriesPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [weeksLimit, setWeeksLimit] = useState(8);

  useEffect(() => {
    const fetchQualityData = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };

        const [kpiRes, timeseriesRes] = await Promise.all([
          fetch(`${API}/api/quality/kpis?limit=${weeksLimit}`, { credentials: 'include', headers }),
          fetch(`${API}/api/quality/timeseries?limit=${weeksLimit}`, {
            credentials: 'include',
            headers,
          }),
        ]);

        if (kpiRes.status === 401 || timeseriesRes.status === 401) {
          router.push('/login');
          return;
        }

        if (kpiRes.ok) {
          const kpiData = await kpiRes.json();
          setKpis(kpiData.data);
        } else {
          toast.error('Failed to load quality KPIs');
        }

        if (timeseriesRes.ok) {
          const seriesData = await timeseriesRes.json();
          setTimeseries(seriesData.data);
        } else {
          toast.error('Failed to load quality trend data');
        }
      } catch (err) {
        console.error('Error loading quality dashboard:', err);
        toast.error('Network error loading quality data');
      } finally {
        setLoading(false);
      }
    };

    fetchQualityData();
  }, [router, weeksLimit]);

  if (loading) {
    return (
      <div className="p-6 space-y-4 animate-pulse bg-gray-50 min-h-screen">
        <div className="h-8 w-64 bg-gray-200 rounded"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="h-28 bg-gray-200 rounded-xl"></div>
          <div className="h-28 bg-gray-200 rounded-xl"></div>
          <div className="h-28 bg-gray-200 rounded-xl"></div>
          <div className="h-28 bg-gray-200 rounded-xl"></div>
        </div>
        <div className="h-72 bg-gray-200 rounded-xl"></div>
      </div>
    );
  }

  return (
    <>
      <Navbar />

      <main className="p-6 bg-gray-50 min-h-screen space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Engineering Quality Center</h1>
            <p className="text-sm text-gray-500">
              Weekly build integrity, test passes, and test coverage metrics
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700">Time Window:</label>
            <select
              value={weeksLimit}
              onChange={(e) => setWeeksLimit(Number(e.target.value))}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={4}>Last 4 Weeks</option>
              <option value={8}>Last 8 Weeks</option>
              <option value={12}>Last 12 Weeks</option>
            </select>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            label="Build Success"
            value={kpis?.buildSuccessRate != null ? `${kpis.buildSuccessRate}%` : '—'}
            status={kpis?.buildSuccessRate && kpis.buildSuccessRate >= 95 ? 'good' : 'warn'}
            subtext={`${kpis?.totalWeeks ?? 0} tracked cycles`}
          />

          <KPICard
            label="E2E Pass Rate"
            value={kpis?.e2eSuccessRate != null ? `${kpis.e2eSuccessRate}%` : '—'}
            status={kpis?.e2eSuccessRate && kpis.e2eSuccessRate >= 90 ? 'good' : 'warn'}
            subtext="Playwright suite runs"
          />

          <KPICard
            label="Code Coverage"
            value={kpis?.avgCoverage != null ? `${kpis.avgCoverage}%` : 'N/A'}
            status={kpis?.avgCoverage && kpis.avgCoverage >= 80 ? 'good' : 'neutral'}
            subtext="Average test coverage"
          />

          <KPICard
            label="Total Commits"
            value={kpis?.totalCommits ?? 0}
            status="neutral"
            subtext={`Latest week: ${kpis?.latest?.week ?? 'N/A'}`}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Coverage & Commits Chart */}
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-base font-semibold text-gray-800 mb-4">
              Code Coverage & Commit Velocity
            </h2>
            {timeseries.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={timeseries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" stroke="#888888" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#888888" fontSize={12} unit="%" domain={[0, 100]} />
                  <YAxis yAxisId="right" orientation="right" stroke="#888888" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    yAxisId="left"
                    dataKey="coverage"
                    name="Coverage (%)"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="commits"
                    name="Commits"
                    fill="#9333ea"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-sm text-gray-400">
                No quality data available for selected window.
              </div>
            )}
          </div>

          {/* Verification Pipeline Consistency */}
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-base font-semibold text-gray-800 mb-4">
              Pipeline Pass Status (Build / Lint / E2E)
            </h2>
            {timeseries.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={timeseries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" stroke="#888888" fontSize={12} />
                  <YAxis
                    stroke="#888888"
                    fontSize={12}
                    domain={[0, 1]}
                    ticks={[0, 1]}
                    tickFormatter={(v) => (v === 1 ? 'PASS' : 'FAIL')}
                  />
                  <Tooltip formatter={(value) => (Number(value) === 1 ? 'PASS' : 'FAIL')} />
                  <Legend />
                  <Line
                    type="stepAfter"
                    dataKey="buildPass"
                    name="Build"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="stepAfter"
                    dataKey="lintPass"
                    name="Lint"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="stepAfter"
                    dataKey="e2ePass"
                    name="E2E"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-sm text-gray-400">
                No pipeline history available.
              </div>
            )}
          </div>
        </div>

        {/* Latest Week Inspection Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-gray-200">
            <h2 className="text-base font-semibold text-gray-800">Weekly Breakdown</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                <tr>
                  <th className="px-5 py-3 font-medium">Week</th>
                  <th className="px-5 py-3 font-medium">Build</th>
                  <th className="px-5 py-3 font-medium">Lint</th>
                  <th className="px-5 py-3 font-medium">E2E Tests</th>
                  <th className="px-5 py-3 font-medium">Coverage</th>
                  <th className="px-5 py-3 font-medium">Commits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {timeseries.map((row) => (
                  <tr key={row.week} className="hover:bg-gray-50/80">
                    <td className="px-5 py-3 font-mono font-medium text-gray-900">{row.week}</td>
                    <td className="px-5 py-3">
                      <StatusBadge
                        passed={row.buildPass === 1}
                        label={row.buildStatus || undefined}
                      />
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge passed={row.lintPass === 1} />
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge passed={row.e2ePass === 1} label={row.testStatus || undefined} />
                    </td>
                    <td className="px-5 py-3 text-gray-700">
                      {row.coverage != null ? `${row.coverage}%` : '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-700">{row.commits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </>
  );
}

function KPICard({
  label,
  value,
  status,
  subtext,
}: {
  label: string;
  value: string | number;
  status: 'good' | 'warn' | 'neutral';
  subtext: string;
}) {
  const statusColors = {
    good: 'text-emerald-600',
    warn: 'text-amber-600',
    neutral: 'text-blue-600',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${statusColors[status]}`}>{value}</p>
      <p className="text-xs text-gray-400 mt-1">{subtext}</p>
    </div>
  );
}

function StatusBadge({ passed, label }: { passed: boolean; label?: string }) {
  if (passed) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
        {label || 'PASS'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
      {label || 'FAIL'}
    </span>
  );
}
