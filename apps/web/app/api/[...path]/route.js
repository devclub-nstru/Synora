
import process from "node:process";

export const dynamic = "force-dynamic";

async function forward(request, { params }) {
  const { path } = await params;
  const base = process.env.SYNORA_API_URL || "http://localhost:4000";
  const url = new URL(
    "/api/" + path.map(encodeURIComponent).join("/"),
    base
  );

  url.search = new URL(request.url).search;

  try {
    const headers = new Headers({
      "content-type": "application/json",
    });

    // Forward existing browser cookies to Express.
    const cookie = request.headers.get("cookie");
    if (cookie) {
      headers.set("cookie", cookie);
    }

    const response = await fetch(url, {
      method: request.method,
      headers,
      ...(!["GET", "HEAD"].includes(request.method)
        ? { body: await request.text() }
        : {}),
      cache: "no-store",
    });

    const responseHeaders = new Headers({
      "content-type":
        response.headers.get("content-type") || "application/json",
    });

    // Forward cookies issued by Express to the browser.
    const cookies = response.headers.getSetCookie?.() || [];

    for (const value of cookies) {
      responseHeaders.append("set-cookie", value);
    }

    return new Response(await response.text(), {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error(
      "Workspace API request failed:",
      error.cause?.code || error.message
    );

    return Response.json(
      { error: "The workspace API is unavailable." },
      { status: 503 }
    );
  }
}

export {
  forward as GET,
  forward as POST,
  forward as PUT,
  forward as PATCH,
  forward as DELETE,
};
