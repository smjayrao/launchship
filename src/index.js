/**
 * launchship.com Worker entrypoint.
 *
 * Static files in ./public are served automatically by the [assets] binding
 * BEFORE this Worker runs, so this handler only sees requests that don't map
 * to a static file — which is where the contact-form endpoint lives.
 *
 * The old Hostinger site appended form submissions to a local text file.
 * Here we persist them to a D1 database (binding: DB) instead.
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env, url);
    }

    // Not an API route and not a static asset → defer to assets (404 page).
    return env.ASSETS.fetch(request);
  },
};

async function handleApi(request, env, url) {
  if (url.pathname === "/api/contact" && request.method === "POST") {
    return handleContact(request, env);
  }
  return json({ error: "Not found" }, 404);
}

async function handleContact(request, env) {
  // Accept either a classic HTML form post or JSON.
  let fields;
  const contentType = request.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) {
      fields = await request.json();
    } else {
      fields = Object.fromEntries((await request.formData()).entries());
    }
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }

  if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
    return json({ error: "Invalid form data" }, 400);
  }

  // Best-effort extraction; the full submission is always kept in `payload`
  // so no field is lost even if the old form used different names.
  const name = pick(fields, ["name", "fullname", "full_name", "your-name"]);
  const email = pick(fields, ["email", "e-mail", "your-email"]);
  const message = pick(fields, ["message", "msg", "comments", "body", "your-message"]);

  await env.DB.prepare(
    `INSERT INTO contact_submissions
       (name, email, message, payload, source_path, ip, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      name,
      email,
      message,
      JSON.stringify(fields),
      new URL(request.url).pathname,
      request.headers.get("cf-connecting-ip"),
      request.headers.get("user-agent")
    )
    .run();

  // If the post came from a plain HTML form (not fetch), redirect to a
  // thank-you page; otherwise return JSON.
  const wantsJson =
    contentType.includes("application/json") ||
    (request.headers.get("accept") || "").includes("application/json");
  if (wantsJson) {
    return json({ ok: true });
  }
  return Response.redirect(new URL("/thank-you.html", request.url), 303);
}

function pick(obj, keys) {
  for (const k of keys) {
    if (obj[k] != null && String(obj[k]).trim() !== "") return String(obj[k]);
  }
  return null;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}
