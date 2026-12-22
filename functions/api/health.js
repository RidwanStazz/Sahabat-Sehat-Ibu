export async function onRequestGet({ env }) {
  const { results } = await env.DB
    .prepare("SELECT * FROM health_logs ORDER BY recorded_at DESC LIMIT 50")
    .all();
  return Response.json({ ok: true, data: results });
}

export async function onRequestPost({ request, env }) {
  const body = await request.json();
  const valuePrimary = Number(body.value_primary);
  if (!Number.isFinite(valuePrimary)) {
    return Response.json({ ok: false, error: "Invalid value_primary" }, { status: 400 });
  }
  const valueSecondary =
    body.value_secondary != null && body.value_secondary !== ""
      ? Number(body.value_secondary)
      : null;
  const now = new Date().toISOString();
  const result = await env.DB
    .prepare(
      `INSERT INTO health_logs (category, value_primary, value_secondary, unit, note, symptom, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      String(body.category || "general"),
      valuePrimary,
      Number.isFinite(valueSecondary) ? valueSecondary : null,
      String(body.unit || ""),
      String(body.note || ""),
      String(body.symptom || ""),
      now
    )
    .run();
  return Response.json({ ok: true, id: result?.meta?.last_row_id ?? null }, { status: 201 });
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
  await env.DB.prepare("DELETE FROM health_logs WHERE id = ?").bind(id).run();
  return Response.json({ ok: true, deletedId: id });
}
