export async function notify(env, message) {
  const res = await fetch(`https://ntfy.sh/${env.NTFY_TOPIC}`, {
    method: "POST",
    body: message,
    headers: { Title: "Ondine", Priority: "high" },
  });

  if (!res.ok) {
    console.error({ message: "Ntfy failed", status: res.status, body: await res.text() });
  }
}