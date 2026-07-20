import { useState, useEffect } from "react";

const BASE = "http://localhost:4000/api/metrics";

export function useMetrics() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [summary, recent, share] = await Promise.all([
          fetch(`${BASE}/summary`).then((r) => r.json()),
          fetch(`${BASE}/recent`).then((r) => r.json()),
          fetch(`${BASE}/model-share`).then((r) => r.json()),
        ]);
        setData({ summary, recent, share });
      } catch (e) {
        console.error("metrics fetch failed:", e.message);
      }
    };
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  return data;
}
