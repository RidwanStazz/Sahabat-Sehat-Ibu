export async function onRequestGet({ env }) {
  const meds = await env.DB
    .prepare("SELECT * FROM medications WHERE active = 1 ORDER BY schedule_time ASC")
    .all();
  const logs = await env.DB
    .prepare("SELECT * FROM medication_logs ORDER BY taken_at DESC LIMIT 100")
    .all();
  return Response.json({ ok: true, medications: meds.results, logs: logs.results });
}

export async function onRequestPost({ request, env }) {
  const body = await request.json();

  if (body.action === "log_taken") {
    await env.DB
      .prepare("INSERT INTO medication_logs (medication_id, taken_at, status) VALUES (?, ?, ?)")
      .bind(Number(body.medication_id), new Date().toISOString(), body.status || "taken")
      .run();
    return Response.json({ ok: true }, { status: 201 });
  }

  await env.DB
    .prepare(
      "INSERT INTO medications (name, dosage, schedule_time, meal_note, active) VALUES (?, ?, ?, ?, 1)"
    )
    .bind(
      body.name,
      body.dosage || "1 tablet",
      body.schedule_time || "08:00",
      body.meal_note || ""
    )
    .run();

  return Response.json({ ok: true }, { status: 201 });
}
