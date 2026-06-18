"use client";
import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function DashboardPage() {

  // ✅ THIS FIXES YOUR LIVE CRASH
  if (typeof window === "undefined") {
    return null;
  }

  const [data, setData] = useState<any>(null);
  const [chart, setChart] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [razorpayReady, setRazorpayReady] = useState(false);

  const getToken = () => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("token");
    }
    return null;
  };

  useEffect(() => {
  const token = getToken();

  if (!token) {
    window.location.href = "/login";
    return;
  }

  // ✅ Load Razorpay script
  const script = document.createElement("script");
  script.src = "https://checkout.razorpay.com/v1/checkout.js";
  script.async = true;

  script.onload = () => {
    console.log("✅ Razorpay loaded");
    setRazorpayReady(true);
  };

  script.onerror = () => {
    console.error("❌ Razorpay failed to load");
  };

  document.body.appendChild(script);

  // ✅ Fetch user
  async function loadUser() {
    try {
      const res = await fetch(`${API}/api/user/me`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      setUser(data);
    } catch (e) {
      console.error("User fetch failed", e);
    }
  }

  // ✅ Load dashboard data
  async function load() {
    try {
      const token = getToken();
      const resSummary = await fetch(`${API}/api/metrics/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });

    // ✅ HANDLE FREE USER ERROR
    if (resSummary.status === 403) {
      console.log("🚫 Access denied (FREE user)");

      setData(null);     // stop dashboard stats
      setChart([]);      // clear chart
      return;            // stop further calls
    }

    // ✅ If allowed → continue
    const summary = await resSummary.json();

    const timeseries = await fetch(`${API}/api/metrics/timeseries`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }).then(r => r.json());

    setData(summary);
    setChart(timeseries);

  } catch (err) {
    console.error("Metrics load error:", err);
  }
}

  loadUser();
  load();

  const id = setInterval(load, 30000);

  return () => clearInterval(id);
}, []);

const handlePayment = async () => {
  try {
    // ✅ Step 1: Call backend
    const res = await fetch(`${API}/api/payment/create-order`, {
      method: "POST",
      headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}` // ✅ ADD
},
      body: JSON.stringify({
  amount: 1000 * 100,
}),
});

    // ✅ Check backend response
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
            headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}` // ✅ ADD
},
            body: JSON.stringify(response),
          });

          const data = await verify.json();

          if (data.success) {
            alert("✅ Payment successful!");
            window.location.href = data.redirect;
          } else {
            alert("❌ Verification failed");
          }

        } catch (err) {
          console.error(err);
          alert("Verification error");
        }
      },

      modal: {
        ondismiss: () => {
          alert("Payment cancelled");
        },
      },
    };

    // ✅ Create Razorpay instance
    const rzp = new (window as any).Razorpay(options);

    rzp.on("payment.failed", () => {
      alert("❌ Payment failed");
    });

    rzp.open();

  } catch (err) {
    console.error(err);
    alert("Payment initialization failed");
  }
};
// ✅ FIXED LOADING CHECK
  if (!user) {
  return <p className="p-6 text-gray-500">Loading dashboard...</p>;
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
            localStorage.removeItem("token");
            window.location.href = "/login";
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
