const ENSURE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
`;

const SETTINGS_KEY = "main";

async function ensureTable(env) {
  await env.DB.prepare(ENSURE_TABLE_SQL).run();
}

export async function onRequestGet({ env }) {
  await ensureTable(env);
  const row = await env.DB
    .prepare("SELECT value_json, updated_at FROM app_settings WHERE key = ?")
    .bind(SETTINGS_KEY)
    .first();

  if (!row || !row.value_json) {
    return Response.json({ ok: true, settings: null, updated_at: null });
  }

  try {
    const parsed = JSON.parse(row.value_json);
    return Response.json({ ok: true, settings: parsed, updated_at: row.updated_at });
  } catch {
    return Response.json({ ok: true, settings: null, updated_at: row.updated_at });
  }
}

async function saveSettings(request, env) {
  await ensureTable(env);
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ ok: false, error: "Settings payload must be an object" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const serialized = JSON.stringify(body);
  // Guard against oversized payloads (e.g., accidental raw multi-MB photo)
  if (serialized.length > 500_000) {
    return Response.json({ ok: false, error: "Settings payload too large" }, { status: 413 });
  }

  await env.DB
    .prepare(
      `INSERT INTO app_settings (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    )
    .bind(SETTINGS_KEY, serialized, now)
    .run();

  return Response.json({ ok: true, updated_at: now });
}

export async function onRequestPost({ request, env }) {
  return saveSettings(request, env);
}

export async function onRequestPut({ request, env }) {
  return saveSettings(request, env);
}
