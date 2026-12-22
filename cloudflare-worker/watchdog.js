import { notify } from "./notify.js"
import { isQuietHours, activeWindowStart, formatParisTime } from "./schedule.js"

const OFFLINE_AFTER_MS = 30 * 60 * 1000

async function loadState(env) {
  return await env.HEARTBEAT_KV.get("state", "json")
}

async function saveState(env, state) {
  await env.HEARTBEAT_KV.put("state", JSON.stringify(state))
}

export async function processHeartbeat(request, env) {
  if (request.headers.get("Authorization") !== `Bearer ${env.DEVICE_TOKEN}`) {
    console.info({ message: "Rejected unknown heartbeat" })
    return new Response("Unauthorized", { status: 401 })
  }

  const state = await loadState(env)
  if (!state?.online) {
    await notify(env, "🔋 Y'a du jus !")
    console.info({ message: "Power on" })
  }

  await saveState(env, { lastSeen: Date.now(), online: true })

  return Response.json({ ok: true })
}

export async function checkOffline(env) {
  const now = Date.now()

  if (isQuietHours(now)) {
    console.info({ message: "Quiet hours, skip" })
    return
  }

  const state = await loadState(env)
  if (!state || !state.online)
    return

  const reference = Math.max(state.lastSeen, activeWindowStart(now))
  if (now - reference < OFFLINE_AFTER_MS)
    return

  const { ok } = await notify(env, `🪫 Hors ligne, dernier signal à ${formatParisTime(state.lastSeen)}`)
  if (!ok) {
    console.info({ message: "Power off not notified, will retry" })
    return
  }

  await saveState(env, { ...state, online: false })
  console.info({ message: "Power off" })
}