const handle = require("../lib/rooms");
async function rpc(op, arg) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, ROOM_SECRET } = process.env;
  const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/dice_api", {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ pass: ROOM_SECRET, op, arg }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error("Supabase " + response.status);
  return response.json();
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json") ||
    req.headers["sec-fetch-site"] === "cross-site" ||
    Number(req.headers["content-length"]) > 4096
  )
    return res.status(400).json({ error: "Solicitud no válida." });
  try {
    const token =
      req.headers.cookie?.match(
        /(?:^|;\s*)ut_session=([a-f0-9]{64})(?:;|$)/,
      )?.[1] || "";
    const ip = req.headers["x-real-ip"] || req.socket?.remoteAddress || "local";
    const cookie = (v) =>
      res.setHeader(
        "Set-Cookie",
        "ut_session=" +
          v +
          "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
          (v ? 2592000 : 0) +
          (process.env.VERCEL ? "; Secure" : ""),
      );
    res
      .status(200)
      .json(await handle(req.body, req.localDb || rpc, { token, cookie, ip }));
  } catch (e) {
    if (!e.public) console.error(e.message);
    res
      .status(e.public ? 400 : 503)
      .json({
        error: e.public
          ? e.message
          : "No se pudo conectar con la sala. Inténtalo de nuevo.",
      });
  }
};
