const QUIET_START_HOUR = 23 // Wifi shut down from 23h ...
const QUIET_END_HOUR = 7    // ... to 7h 

const parisClock = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
})

function parisTime(timestamp) {
  const parts = parisClock.formatToParts(new Date(timestamp))
  const get = (type) => Number(parts.find((p) => p.type === type).value)
  return { hour: get("hour"), minute: get("minute") }
}

export function formatParisTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function isQuietHours(timestamp) {
  const { hour } = parisTime(timestamp)
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR
}

export function activeWindowStart(now) {
  const { hour, minute } = parisTime(now)
  const minutesSinceStart = (hour - QUIET_END_HOUR) * 60 + minute
  return now - minutesSinceStart * 60 * 1000
}