import { Router } from 'express';
import { logRequest } from '../lib/logRequest.js';
import { traceLLMCall } from '../lib/aiTracer.js';

const r = Router();

r.post('/', async (req, res) => {
  const { message, model = 'claude-sonnet-4-20250514' } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'message is required' });
  }

  const start = Date.now();

  try {
    const result = await traceLLMCall(
      {
        provider: 'anthropic',
        model,
      },
      async () => {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            max_tokens: 1024,
            messages: [{ role: 'user', content: message }],
          }),
        });

        const json = await response.json();

        if (!response.ok) {
          const errMsg = json.error?.message ?? `Claude error (${response.status})`;
          const err = new Error(errMsg);
          err.status = response.status;
          throw err;
        }

        return {
          json,
          promptTokens: json.usage?.input_tokens ?? 0,
          completionTokens: json.usage?.output_tokens ?? 0,
        };
      }
    );

    await logRequest({
      model,
      method: 'POST',
      path: '/v1/messages',
      status: 200,
      latencyMs: Date.now() - start,
      inputTok: result.promptTokens,
      outputTok: result.completionTokens,
    });

    res.json({
      reply: result.json.content?.[0]?.text ?? '',
      model,
      usage: result.json.usage,
      latencyMs: Date.now() - start,
    });
  } catch (err) {
    const status = err?.status || 500;
    await logRequest({
      model,
      method: 'POST',
      path: '/v1/messages',
      status,
      latencyMs: Date.now() - start,
    });
    res.status(status).json({ error: err.message });
  }
});

export default r;
