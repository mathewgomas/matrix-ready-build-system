import { Router } from "express";
import { logRequest } from "../lib/logRequest.js";

const r = Router();

r.post("/", async (req, res) => {
  const { message, model = "claude-sonnet-4-20250514" } = req.body;

  if (!message) {
    return res.status(400).json({ error: "message is required" });
  }

  const start = Date.now();

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        messages: [{ role: "user", content: message }],
      }),
    });

    const json = await response.json();

    await logRequest({
      model,
      method: "POST",
      path: "/v1/messages",
      status: response.status,
      latencyMs: Date.now() - start,
      inputTok: json.usage?.input_tokens ?? 0,
      outputTok: json.usage?.output_tokens ?? 0,
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: json.error?.message ?? "Claude error" });
    }

    res.json({
      reply: json.content?.[0]?.text ?? "",
      model,
      usage: json.usage,
      latencyMs: Date.now() - start,
    });

  } catch (err) {
    await logRequest({
      model,
      method: "POST",
      path: "/v1/messages",
      status: 500,
      latencyMs: Date.now() - start,
    });
    res.status(500).json({ error: err.message });
  }
});

export default r;
