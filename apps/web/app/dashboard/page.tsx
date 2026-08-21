'use client';

import { toast } from 'sonner';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: unknown) => {
      open: () => void;
      on: (event: string, callback: () => void) => void;
    };
  }
}

const API = process.env.NEXT_PUBLIC_API_URL;
console.log('NEXT_PUBLIC_API_URL=', API);

export default function DashboardPage() {
  const router = useRouter();

  console.log('✅ API:', API);

  interface DashboardData {
    total: number;
    tokens: number;
    avgMs: number;
    successRate: string;
    users: number;
    orders: number;
    revenue: number;
  }

  interface User {
    id: number;
    email: string;
    name?: string;
    plan: 'FREE' | 'PRO';
  }

  interface ChartPoint {
    time: string;
    requests: number;
    tokens: number;
    latency: number;
  }

  // ✅ Dashboard State
  const [days, setDays] = useState(1);

  const [data, setData] = useState<DashboardData | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [chart, setChart] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [razorpayReady, setRazorpayReady] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };

        const userRes = await fetch(`${API}/api/user/me`, {
          credentials: 'include',
          headers,
        });

        if (userRes.status === 401 || !userRes.ok) {
          setUser(null);
          router.push('/login');
          return;
        }

        const userData = await userRes.json();
        setUser(userData.data ?? userData);

        const [summaryResult, chartResult] = await Promise.allSettled([
          fetch(`${API}/api/metrics/summary?days=${days}`, {
            credentials: 'include',
            headers,
          }),
          fetch(`${API}/api/metrics/timeseries`, {
            credentials: 'include',
            headers,
          }),
        ]);

        if (summaryResult.status === 'fulfilled' && summaryResult.value.ok) {
          const summary = await summaryResult.value.json();
          setData(summary.data);
        } else {
          console.error('Failed to load summary');
          toast.error('Metrics unavailable');
        }

        if (chartResult.status === 'fulfilled' && chartResult.value.ok) {
          const chartData = await chartResult.value.json();
          setChart(chartData.data);
        } else {
          console.error('Failed to load chart');
          toast.error('Chart unavailable');
        }
      } catch (err) {
        console.error(err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
    const interval = setInterval(loadDashboard, 30000);
    return () => clearInterval(interval);
  }, [router, days]);

  // ✅ Load Razorpay safely
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!window.Razorpay) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';

      script.onload = () => {
        console.log('✅ Razorpay loaded');
        setRazorpayReady(true);
      };

      script.onerror = () => {
        console.error('❌ Razorpay failed');
      };

      document.body.appendChild(script);
    } else {
      queueMicrotask(() => {
        setRazorpayReady(true);
      });
    }
  }, []);

  // ✅ USER
  const handlePayment = async () => {
    try {
      const res = await fetch(`${API}/api/payment/create-order`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: 1000 * 100,
        }),
      });

      if (!res.ok) {
        throw new Error('Backend error while creating order');
      }

      const order = await res.json();

      // ✅ Check Razorpay loaded
      if (!window.Razorpay) {
        alert('Razorpay SDK not loaded. Please refresh.');
        return;
      }

      // ✅ Configure Razorpay
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: 'Matrix Dashboard Live',
        description: 'Pro Plan',
        order_id: order.order_id,

        handler: async function (response: RazorpayResponse) {
          try {
            const verify = await fetch(`${API}/api/payment/verify-payment`, {
              method: 'POST',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(response),
            });

            const data = await verify.json();

            if (data.success) {
              toast.success('Payment successful!');
              window.location.href = data.redirect;
            } else {
              toast.error('Verification failed');
            }
          } catch (err) {
            console.error(err);
            toast.error('Verification error');
          }
        },

        modal: {
          ondismiss: () => {
            toast('Payment cancelled');
          },
        },
      };

      // ✅ Create Razorpay instance
      const rzp = new window.Razorpay(options);

      rzp.on('payment.failed', () => {
        toast.error('Payment failed');
      });

      rzp.open();
    } catch (err) {
      console.error(err);
      toast.error('Payment initialization failed');
    }
  };
  // ✅ FIXED LOADING CHECK
  if (loading) {
    return (
      <div className="p-6 space-y-4 animate-pulse">
        <div className="h-6 w-48 bg-gray-200 rounded"></div>
        <div className="h-32 bg-gray-200 rounded"></div>
        <div className="h-32 bg-gray-200 rounded"></div>
      </div>
    );
  }

  if (!loading && !user) {
    return null; // ✅ FIX: DO NOT render fallback UI
  }
  // ✅ MAIN RETURN
  return (
    <>
      <Navbar />

      <div className="p-6 bg-gray-50 min-h-screen space-y-6">
        {/* ✅ Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h1 className="text-2xl font-bold text-gray-900">Model Integration Dashboard</h1>

          <div className="flex gap-3 items-center flex-wrap">
            {user?.plan === 'PRO' && (
              <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">
                ✅ PRO USER
              </span>
            )}

            {user?.plan !== 'PRO' && (
              <button
                data-testid="upgrade-to-pro-btn"
                disabled={!razorpayReady}
                onClick={handlePayment}
                className="..."
              >
                Upgrade to Pro
              </button>
            )}
            <button
              onClick={() => {
                document.cookie = 'token=; Max-Age=0; path=/';
                localStorage.removeItem('token');
                window.location.href = '/login';
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 hover-scale"
            >
              Logout
            </button>

            <span className="text-xs text-gray-400">Auto-refreshes every 30s</span>
          </div>
        </div>
        {/* ✅ Date Filter */}
        <div className="mb-4">
          <label className="mr-2 font-medium">Date Range:</label>

          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="border rounded px-3 py-2"
          >
            <option value={1}>Today</option>
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>
        </div>

        {/* ✅ Business Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card label="Users" value={data?.users ?? 'Unavailable'} color="blue" />

          <Card label="Orders" value={data?.orders ?? 'Unavailable'} color="purple" />

          <Card
            label="Revenue"
            value={data?.revenue != null ? `₹${data.revenue}` : 'Unavailable'}
            color="green"
          />
        </div>

        {/* ✅ AI Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card label="Requests" value={data?.total ?? 'Unavailable'} color="blue" />

          <Card label="Tokens" value={data?.tokens ?? 'Unavailable'} color="purple" />

          <Card
            label="Avg Latency"
            value={data?.avgMs != null ? `${data.avgMs} ms` : 'Unavailable'}
            color="amber"
          />

          <Card
            label="Success %"
            value={data?.successRate != null ? `${data.successRate}%` : 'Unavailable'}
            color="green"
          />
        </div>
        {/* ✅ Upgrade message */}
        {user?.plan !== 'PRO' && (
          <div className="bg-yellow-100 border border-yellow-300 text-yellow-800 p-4 rounded-lg flex items-center justify-between">
            <span>🚀 Upgrade to PRO to unlock analytics</span>

            <button
              onClick={handlePayment}
              className="ml-4 text-sm bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600 hover-scale"
            >
              Upgrade
            </button>
          </div>
        )}
        {/* ✅ API Status */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 hover-scale hover:shadow-md">
          <h2 className="text-sm font-semibold text-gray-600 mb-2">API Status</h2>

          <p className="text-sm text-gray-500 flex items-center gap-2">
            Connected to
            <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{API}</span>
          </p>
        </div>

        {/* ✅ Request Activity */}
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <h2 className="font-semibold mb-4">Request Activity</h2>

          {chart?.length ? (
            <div className="transition-opacity duration-500 opacity-100">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chart}>
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />

                  <Line
                    type="natural"
                    dataKey="requests"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={true}
                    animationDuration={1200}
                    animationBegin={200}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-12 text-center text-gray-500">Chart data unavailable</div>
          )}
        </div>
      </div>
    </>
  );
}
type CardProps = {
  label: string;
  value: string | number | null;
  color: string;
};

function Card({ label, value, color }: CardProps) {
  const colors: Record<string, string> = {
    blue: 'text-blue-600',
    purple: 'text-purple-600',
    amber: 'text-amber-600',
    green: 'text-green-600',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-xs text-gray-500 mb-1">{label}</p>

      <p className={'text-2xl font-bold ' + colors[color]}>{value ?? '—'}</p>
    </div>
  );
}
