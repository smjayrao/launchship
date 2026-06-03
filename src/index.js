/**
 * launchship.com Worker entrypoint.
 *
 * Static files in ./public are served automatically by the [assets] binding
 * BEFORE this Worker runs, so this handler only sees requests that don't map
 * to a static file — which is exactly where API / form-handling routes live.
 *
 * The Hostinger site had server-side form handling that a static crawl cannot
 * recover. Re-implement that logic in the /api/* routes below (e.g. send the
 * submission through an email API such as Resend/SendGrid, or store it in D1).
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // API / form-handling routes.
    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env, url);
    }

    // Anything else that wasn't a static asset: defer to the assets binding
    // (this is what produces the configured 404 page).
    return env.ASSETS.fetch(request);
  },
};

async function handleApi(request, env, url) {
  // Example contact-form endpoint. Wire this up to match your old form's
  // action/method, then replace the TODO with a real email/storage call.
  if (url.pathname === "/api/contact" && request.method === "POST") {
    let data;
    const contentType = request.headers.get("content-type") || "";
    try {
      if (contentType.includes("application/json")) {
        data = await request.json();
      } else {
        data = Object.fromEntries((await request.formData()).entries());
      }
    } catch {
      return json({ error: "Invalid request body" }, 400);
    }

    // TODO: deliver the submission. Example with Resend:
    //   await fetch("https://api.resend.com/emails", {
    //     method: "POST",
    //     headers: {
    //       Authorization: `Bearer ${env.RESEND_API_KEY}`,
    //       "Content-Type": "application/json",
    //     },
    //     body: JSON.stringify({
    //       from: "site@launchship.com",
    //       to: env.CONTACT_TO_EMAIL,
    //       subject: "New contact form submission",
    //       text: JSON.stringify(data, null, 2),
    //     }),
    //   });

    console.log("Contact submission received:", data);
    return json({ ok: true });
  }

  return json({ error: "Not found" }, 404);
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}
