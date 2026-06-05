"use client";
import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [chart, setChart] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const [s, t] = await Promise.all([
          fetch(`${API}/api/metrics/summary`).then(r => r.json()),
          fetch(`${API}/api/metrics/timeseries`).then(r => r.json()),
        ]);
        setData(s);
        setChart(t);
      } catch (e) {
        console.error(e);
      }
    }
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  if (!data) return <p className="p-6 text-gray-500">Loading dashboard...</p>;

  return (
    <div className="p-6 bg-gray-50 min-h-screen space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Model Integration Dashboard</h1>
        <span className="text-xs text-gray-400">Auto-refreshes every 10s</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card label="Total Requests" value={data.total} color="blue" />
        <Card label="Tokens Used" value={data.tokens?.toLocaleString()} color="purple" />
        <Card label="Avg Latency" value={data.avgMs + "ms"} color="amber" />
        <Card label="Success Rate" value={data.successRate + "%"} color="green" />
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200">
        <h2 className="text-sm font-semibold text-gray-600 mb-4">Request Timeline</h2>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chart}>
            <XAxis dataKey="time" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line type="monotone" dataKey="requests" stroke="#3b82f6" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200">
        <h2 className="text-sm font-semibold text-gray-600 mb-2">API Status</h2>
        <p className="text-sm text-gray-500">
          Connected to <span className="font-mono text-xs bg-gray-100 px-1 rounded">{API}</span>
        </p>
      </div>
    </div>
  );
}

function Card({ label, value, color }: { label: string; value: any; color: string }) {
  const colors: any = {
    blue: "text-blue-600",
    purple: "text-purple-600",
    amber: "text-amber-600",
    green: "text-green-600",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={"text-2xl font-bold " + colors[color]}>{value ?? "—"}</p>
    </div>
  );
}
