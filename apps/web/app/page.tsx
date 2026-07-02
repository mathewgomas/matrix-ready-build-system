import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-50">

      {/* ✅ HERO */}
      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold text-gray-900">
          AI Analytics Dashboard
        </h1>

        <p className="mt-6 text-lg text-gray-600 max-w-2xl mx-auto">
          Monitor AI requests, tokens, revenue and performance
          in one unified dashboard.
        </p>

        <div className="mt-8 flex justify-center gap-4">
          <Link
            href="/register"
            className="px-6 py-3 bg-black text-white rounded-lg"
          >
            Start Free Today
          </Link>

          <Link
            href="/login"
            className="px-6 py-3 border border-gray-300 rounded-lg"
          >
            Login
          </Link>
        </div>
      </section>
      {/* ✅ DASHBOARD PREVIEW */}
      <section className="max-w-6xl mx-auto px-6 pb-20 text-center">
        <h2 className="text-3xl font-semibold mb-6">
          See Everything in Real Time
        </h2>

        <div className="bg-white rounded-xl shadow p-6">
          <p>Users: 1,245</p>
          <p>Revenue: ₹85,000</p>
          <p>Requests: 52,981</p>
          <p>Latency: 210 ms</p>
        </div>
      </section>
      {/* ✅ FEATURES */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-3 gap-6">

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-lg">Analytics</h3>
            <p className="mt-2 text-gray-600">
              Track requests, tokens and latency.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-lg">Payments</h3>
            <p className="mt-2 text-gray-600">
              Upgrade users using Razorpay.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-lg">Admin Tools</h3>
            <p className="mt-2 text-gray-600">
              Manage plans and users.
            </p>
          </div>

        </div>
      </section>
      {/* ✅ PRICING */}
      <section className="max-w-6xl mx-auto px-6 pb-24 text-center">
        <h2 className="text-3xl font-semibold mb-8">
          Pricing
        </h2>

        <div className="grid md:grid-cols-2 gap-6">

          <div className="bg-white p-6 rounded-xl border">
            <h3 className="text-xl font-semibold">FREE</h3>
            <p className="text-gray-600 mt-2">₹0/month</p>

            <ul className="mt-4 text-sm text-gray-600 space-y-2">
              <li>✔ Dashboard</li>
              <li>✔ Profile</li>
              <li>✔ Basic analytics</li>
            </ul>

            <Link href="/register" className="block mt-6 bg-black text-white py-2 rounded">
              Get Started
            </Link>
          </div>

          <div className="bg-black text-white p-6 rounded-xl">
            <h3 className="text-xl font-semibold">PRO</h3>
            <p className="mt-2">₹999/month</p>

            <ul className="mt-4 text-sm space-y-2">
              <li>✔ Advanced analytics</li>
              <li>✔ Revenue insights</li>
              <li>✔ Faster support</li>
            </ul>

            <Link href="/dashboard" className="block mt-6 bg-white text-black py-2 rounded">
              Upgrade
            </Link>
          </div>

        </div>
      </section>
      {/* ✅ TESTIMONIALS */}
      <section className="max-w-6xl mx-auto px-6 pb-24 text-center">
        <h2 className="text-3xl font-semibold mb-8">
          What Users Say
        </h2>

        <div className="grid md:grid-cols-3 gap-6">

          <div className="bg-white p-6 rounded-xl shadow">
            ⭐⭐⭐⭐⭐
            <p className="mt-2 text-gray-600">
              &quot;Amazing insights into our AI usage.&quot;
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            ⭐⭐⭐⭐⭐
            <p className="mt-2 text-gray-600">
              &quot;Helped us scale faster.&quot;
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            ⭐⭐⭐⭐⭐
            <p className="mt-2 text-gray-600">
              &quot;Best dashboard for analytics.&quot;
            </p>
          </div>

        </div>
      </section>
    {/* ✅ FAQ */}
      <section className="max-w-4xl mx-auto px-6 pb-24">
        <h2 className="text-3xl font-semibold mb-8 text-center">
          FAQ
        </h2>

        <div className="space-y-4 text-gray-600">
          <p><strong>Is it free?</strong> Yes, free plan available.</p>
          <p><strong>How to upgrade?</strong> Use Razorpay billing.</p>
          <p><strong>Can I cancel?</strong> Anytime.</p>
        </div>
      </section>
      {/* ✅ CTA */}
      <section className="bg-black text-white text-center py-16">
        <h2 className="text-3xl font-bold">
          Ready to grow your AI business?
        </h2>

        <Link
          href="/register"
          className="inline-block mt-6 bg-white text-black px-6 py-3 rounded-lg"
        >
          Start Free Today
        </Link>
      </section>
      {/* ✅ FOOTER */}
      <footer className="text-center text-sm text-gray-400 py-6">
        © 2026 AI Analytics Dashboard
      </footer>

    </main>
  );
}

