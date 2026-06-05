"use client";

export default function Charts({ data }: any) {
  if (!data) return null;

  return (
    <div className="mt-6 p-4 bg-white rounded-xl shadow">
      <h2 className="text-sm font-semibold mb-2">
        📈 Charts (placeholder)
      </h2>

      <p>Total Requests: {data.summary.total}</p>
      <p>Tokens: {data.summary.tokens}</p>
    </div>
  );
}

