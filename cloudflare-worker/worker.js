import { processHeartbeat, checkOffline } from "./watchdog.js"

export default {
  async fetch(request, env, ctx) { // Called from esp32 HTTP request
    const url = new URL(request.url)

    if (url.pathname === "/heartbeat" && request.method === "POST") {
      return processHeartbeat(request, env)
    }

    return new Response("Hello World!")
  },

  // Called by cron
  async scheduled(event, env, ctx) {
    await checkOffline(env);
  },
};