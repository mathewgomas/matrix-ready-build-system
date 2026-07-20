import prisma from "./prisma.js";

export async function logRequest({
  model,
  method,
  path,
  status,
  latencyMs,
  inputTok = 0,
  outputTok = 0,
}) {
  try {
    await prisma.requestLog.create({
      data: { model, method, path, status, latencyMs, inputTok, outputTok },
    });
  } catch (e) {
    console.error("logRequest failed:", e.message);
  }
}
