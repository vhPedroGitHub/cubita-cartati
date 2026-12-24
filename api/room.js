const handle = require("../lib/rooms");
async function sync(room_id, expected, payload) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, ROOM_SECRET } = process.env;
  const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/room_sync", {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ pass: ROOM_SECRET, room_id, expected, payload }),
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
    Number(req.headers["content-length"]) > 4096
  )
    return res.status(400).json({ error: "Solicitud no válida." });
  try {
    res.status(200).json(await handle(req.body, sync));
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
