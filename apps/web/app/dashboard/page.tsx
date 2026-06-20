"use client";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function DashboardPage() {
	const router = useRouter();

// ✅ ADD HERE
  console.log("✅ API:", API);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [chart, setChart] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [razorpayReady, setRazorpayReady] = useState(false);

function reloadDashboard() {
  window.location.reload();
}

  useEffect(() => {
  const loadAll = async () => {
    try {

      // ✅ Load Razorpay safely
      if (!(window as any).Razorpay) {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => {
          console.log("✅ Razorpay loaded");
          setRazorpayReady(true);
        };
        script.onerror = () => {
          console.error("❌ Razorpay failed");
        };
        document.body.appendChild(script);
      } else {
        setRazorpayReady(true);
      }

      // ✅ USER
      const userRes = await fetch(`${API}/api/user/me`, {
      credentials: "include", // ✅ VERY IMPORTANT
      });

      if (userRes.status === 401) {
        localStorage.removeItem("token");
        router.replace("/login");
        return;
      }

      const userData = await userRes.json();
      setUser(userData);

      // ✅ SUMMARY
      const resSummary = await fetch(`${API}/api/metrics/summary`, {
      credentials: "include",
      });

      if (resSummary.status === 403) {
        setData(null);
        setChart([]);
        return;
      }

      const summary = await resSummary.json();

      // ✅ TIMESERIES
      const chartData = await fetch(`${API}/api/metrics/timeseries`, {
      credentials: "include",
      }).then(r => r.json());

      setData(summary);
      setChart(chartData);

    } catch (err) {
      console.error("Dashboard error:", err);
    } finally {
      setLoading(false);
    }
    };

  loadAll();

  const interval = setInterval(loadAll, 30000);
  return () => clearInterval(interval);

}, [router]);

const handlePayment = async () => {
  try {

  const res = await fetch(`${API}/api/payment/create-order`, {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    amount: 1000 * 100,
  }),
});

    if (!res.ok) {
      throw new Error("Backend error while creating order");
    }

    const order = await res.json();

    // ✅ Check Razorpay loaded
    if (!(window as any).Razorpay) {
      alert("Razorpay SDK not loaded. Please refresh.");
      return;
    }

    // ✅ Configure Razorpay
    const options = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency,
      name: "Matrix Dashboard Live",
      description: "Pro Plan",
      order_id: order.order_id,

      handler: async function (response: any) {
        try {
          const verify = await fetch(`${API}/api/payment/verify-payment`, {
           method: "POST",
           credentials: "include",
           headers: {
           "Content-Type": "application/json",
           },
           body: JSON.stringify(response),
         });

          const data = await verify.json();

          if (data.success) {
            toast.success("Payment successful!");
            window.location.href = data.redirect;
          } else {
            toast.error("Verification failed");
          }

        } catch (err) {
          console.error(err);
          toast.error("Verification error");
        }
      },

      modal: {
        ondismiss: () => {
          toast("Payment cancelled");
        },
      },
    };

    // ✅ Create Razorpay instance
    const rzp = new (window as any).Razorpay(options);

    rzp.on("payment.failed", () => {
      toast.error("Payment failed");
    });

    rzp.open();

  } catch (err) {
    console.error(err);
    toast.error("Payment initialization failed");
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

if (!user) {
  return (
    <div className="p-6 text-center space-y-3">
      <p className="text-red-500">
        Failed to load dashboard
      </p>

      <button
        onClick={reloadDashboard}
        className="bg-blue-600 text-white px-4 py-2 rounded"
      >
        Retry 🔄
      </button>
    </div>
  );
}
// ✅ MAIN RETURN
  return (
  <div className="p-6 bg-gray-50 min-h-screen space-y-6">

    {/* ✅ Header */}
    <div className="flex items-center justify-between">
      <h1 className="text-2xl font-bold text-gray-900">
        Model Integration Dashboard
      </h1>

      <div className="flex gap-3 items-center">

        {user?.plan === "PRO" && (
          <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">
            ✅ PRO USER
          </span>
        )}

        {user?.plan !== "PRO" && (
          <button
            disabled={!razorpayReady}
            onClick={handlePayment}
            className="px-4 py-2 rounded-lg text-sm bg-blue-600 text-white"
          >
            Upgrade to Pro 🚀
          </button>
        )}

        <button
          onClick={() => {
          }}
          className="bg-red-500 text-white px-3 py-1 rounded text-xs"
        >
          Logout
        </button>

        <span className="text-xs text-gray-400">
          Auto-refreshes every 30s
        </span>

      </div>
    </div>

    {/* ✅ Upgrade message */}
    {user?.plan !== "PRO" && (
      <div className="bg-yellow-100 border border-yellow-300 text-yellow-800 p-4 rounded-lg">
        🚀 Upgrade to PRO to unlock analytics
      </div>
    )}

    {/* ✅ API Status */}
    <div className="bg-white p-4 rounded-xl border border-gray-200">
      <h2 className="text-sm font-semibold text-gray-600 mb-2">
        API Status
      </h2>
      <p className="text-sm text-gray-500">
        Connected to{" "}
        <span className="font-mono text-xs bg-gray-100 px-1 rounded">
          {API}
        </span>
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
