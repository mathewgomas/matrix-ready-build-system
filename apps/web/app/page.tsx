import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold text-gray-900">
          AI Analytics Dashboard
        </h1>

        <p className="mt-6 text-lg text-gray-600 max-w-2xl mx-auto">
          Monitor requests, tokens, revenue, latency, and business
          metrics in one unified dashboard.
        </p>

        <div className="mt-8 flex justify-center gap-4">
          <Link
            href="/register"
            className="px-6 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Get Started
          </Link>

          <Link
            href="/login"
            className="px-6 py-3 rounded-lg border border-gray-300"
          >
            Login
          </Link>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-3 gap-6">

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-lg">
              Analytics
            </h3>

            <p className="mt-2 text-gray-600">
              Track requests, latency, token usage and growth.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-lg">
              Payments
            </h3>

            <p className="mt-2 text-gray-600">
              Upgrade users to PRO using Razorpay integration.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-lg">
              Admin Tools
            </h3>

            <p className="mt-2 text-gray-600">
              Manage users, plans and dashboard insights.
            </p>
          </div>

        </div>
      </section>
    </main>
  );
}
