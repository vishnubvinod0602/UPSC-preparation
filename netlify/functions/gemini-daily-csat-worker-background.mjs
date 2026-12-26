import { timingSafeEqual } from "node:crypto";
import { adapt } from "./_compat.mjs";
import { runGeminiDailyCsatScheduler } from "./gemini-daily-csat-scheduler.mjs";

export default adapt(async (event) => {
  const expected = String(process.env.NETLIFY_API_SECRET || "").trim();
  const supplied = String(event.headers?.["x-upsc-worker-secret"] || event.headers?.["X-Upsc-Worker-Secret"] || "").trim();
  if (!expected || !supplied || supplied.length !== expected.length || !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) {
    return { statusCode: 401, headers: { "Cache-Control": "no-store" }, body: "Unauthorized" };
  }
  await runGeminiDailyCsatScheduler();
  return { statusCode: 202, headers: { "Cache-Control": "no-store" }, body: "Accepted" };
});
