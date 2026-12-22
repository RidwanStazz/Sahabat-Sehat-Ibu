export async function onRequestGet({ env }) {
  const { results } = await env.DB
    .prepare("SELECT * FROM health_logs ORDER BY recorded_at DESC LIMIT 50")
    .all();
  return Response.json({ ok: true, data: results });
}

export async function onRequestPost({ request, env }) {
  const body = await request.json();
  const now = new Date().toISOString();
  await env.DB
    .prepare(
      `INSERT INTO health_logs (category, value_primary, value_secondary, unit, note, symptom, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      body.category || "general",
      Number(body.value_primary),
      body.value_secondary != null ? Number(body.value_secondary) : null,
      body.unit || "",
      body.note || "",
      body.symptom || "",
      now
    )
    .run();
  return Response.json({ ok: true }, { status: 201 });
}
