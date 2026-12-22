export async function notify(env, message) {
  const res = await fetch(`https://ntfy.sh/${env.NTFY_TOPIC}`, {
    method: "POST",
    body: message,
    headers: {
      Title: "Ondine",
      Priority: "high",
      Authorization: `Bearer ${env.NTFY_TOKEN}`,
    },
  });

    const body = await res.text();
    if (!res.ok) {
      console.error({ message: "Ntfy failed", status: res.status, body: body })
    }

    return { status: res.status, body };
}