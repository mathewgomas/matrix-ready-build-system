const API_URL = import.meta.env.VITE_API_URL;

export async function processText(text, token) {
  const res = await fetch(`${API_URL}/process/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ text }),
  });

  return res.json();
}

