import { useState, useEffect } from 'react';

const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const BASE = `${API_ORIGIN}/api/metrics`;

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
        console.error('metrics fetch failed:', e.message);
      }
    };
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  return data;
}
