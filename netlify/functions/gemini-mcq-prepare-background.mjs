import { runGeminiDailyMcqScheduler } from "./gemini-daily-mcq-scheduler.mjs";
import { getAppsScriptSecret } from "./_apps-script-config.mjs";

// Netlify treats the -background suffix as an asynchronous invocation and
// immediately acknowledges accepted requests with HTTP 202.
export default async function handler(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const expected = getAppsScriptSecret();
    if (typeof body.secret !== "string" || body.secret.length !== expected.length || body.secret !== expected) {
      return new Response("Not found", { status: 404 });
    }
    await runGeminiDailyMcqScheduler();
  } catch (error) {
    console.error("[gemini-mcq-prepare-background] preparation failed:", String(error?.message || error).slice(0, 350));
  }
}
