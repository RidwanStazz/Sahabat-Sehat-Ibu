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
    const medId = Number(body.medication_id);
    if (!Number.isSafeInteger(medId) || medId <= 0) {
      return Response.json({ ok: false, error: "Invalid medication_id" }, { status: 400 });
    }
    const status = body.status === "untaken" ? "untaken" : "taken";
    const result = await env.DB
      .prepare("INSERT INTO medication_logs (medication_id, taken_at, status) VALUES (?, ?, ?)")
      .bind(medId, new Date().toISOString(), status)
      .run();
    return Response.json({ ok: true, id: result?.meta?.last_row_id ?? null }, { status: 201 });
  }

  const name = String(body.name || "").trim();
  if (!name) {
    return Response.json({ ok: false, error: "Medication name is required" }, { status: 400 });
  }

  const result = await env.DB
    .prepare(
      "INSERT INTO medications (name, dosage, schedule_time, meal_note, active) VALUES (?, ?, ?, ?, 1)"
    )
    .bind(
      name,
      String(body.dosage || "1 tablet"),
      String(body.schedule_time || "08:00"),
      String(body.meal_note || "")
    )
    .run();

  return Response.json({ ok: true, id: result?.meta?.last_row_id ?? null }, { status: 201 });
}

export async function onRequestPut({ request, env }) {
  const body = await request.json();
  const id = Number(body.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json({ ok: false, error: "Invalid id" }, { status: 400 });
  }
  const name = String(body.name || "").trim();
  if (!name) {
    return Response.json({ ok: false, error: "Medication name is required" }, { status: 400 });
  }
  const active = body.active === 0 || body.active === false ? 0 : 1;
  await env.DB
    .prepare(
      "UPDATE medications SET name = ?, dosage = ?, schedule_time = ?, meal_note = ?, active = ? WHERE id = ?"
    )
    .bind(
      name,
      String(body.dosage || "1 tablet"),
      String(body.schedule_time || "08:00"),
      String(body.meal_note || ""),
      active,
      id
    )
    .run();
  return Response.json({ ok: true, id });
}

export async function onRequestDelete({ request, env }) {
  const url = new URL(request.url);
  let rawId = url.searchParams.get("id");
  if (!rawId) {
    try {
      const body = await request.json();
      rawId = body?.id != null ? String(body.id) : null;
    } catch {
      rawId = null;
    }
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json({ ok: false, error: "Invalid id" }, { status: 400 });
  }
  await env.DB.prepare("UPDATE medications SET active = 0 WHERE id = ?").bind(id).run();
  return Response.json({ ok: true, deletedId: id });
}
