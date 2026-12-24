const { randomBytes, createHash } = require("node:crypto");
const engine = require("./engine");
function check(ok, message = "Acción no válida.") {
  if (!ok) throw Object.assign(new Error(message), { public: true });
}
module.exports = async function handle(b, sync) {
  const { op, token } = b;
  check(typeof token === "string" && /^[a-f0-9]{64}$/.test(token));
  const key = createHash("sha256").update(token).digest("hex");
  const code =
    op === "create" ? randomBytes(4).toString("hex").toUpperCase() : b.code;
  check(
    typeof code === "string" && /^[A-F0-9]{8}$/.test(code),
    "Revisa el código de 8 caracteres.",
  );
  const { core, html, modal, notice, act } = engine();
  const { esc, characters } = core;
  let version = 0,
    room,
    body,
    waiting = true;
  if (op === "create") {
    check(
      ["ffa", "team"].includes(b.mode) &&
        Number.isInteger(b.goal) &&
        b.goal >= 3 &&
        b.goal <= 99,
      "Elige una meta entre 3 y 99.",
    );
    room = { mode: b.mode, goal: b.goal, seats: [], state: null };
  } else {
    const row = await sync(code, 0, null);
    check(row, "La sala no existe o ya caducó.");
    room = row.data;
    version = row.version;
  }
  const { seats, mode, goal } = room;
  let me = seats.findIndex((s) => s.key === key);
  const previous = JSON.stringify(room);
  if (me < 0 && ["create", "join"].includes(op)) {
    check(!room.state, "La partida ya empezó.");
    check(seats.length < (mode === "team" ? 4 : 12), "La sala está llena.");
    check(
      typeof b.name === "string" &&
        /^[\p{L}\p{M}0-9 ._-]{1,24}$/u.test(b.name.trim()),
      "Usa letras, números o espacios en el nombre.",
    );
    const name = b.name.trim();
    check(
      !seats.some((s) => s.name.toLowerCase() === name.toLowerCase()),
      "Ese nombre ya está en uso.",
    );
    check(characters.some((c) => c.id === b.char));
    me = seats.push({ key, name, char: b.char }) - 1;
  }
  check(me >= 0, "Entra desde el navegador con el que te uniste.");
  if (op === "poll" && version === b.version) return { same: true };
  if (op === "start" || op === "move")
    check(version === b.version, "La mesa cambió. Vuelve a intentarlo.");
  const ready = seats.length >= (mode === "team" ? 4 : 2);
  if (op === "start") {
    check(!room.state && me === 0 && ready);
    core.init({
      mode,
      goal,
      names: seats.map((s) => s.name),
      chars: seats.map((s) => s.char),
    });
    room.state = core.state;
  }
  if (!room.state) {
    check(op !== "move");
    body = `<section class="panel stack"><span class="eyebrow">Invita a tu gente</span><h1 class="gold code">${code}</h1><button id="copy">Copiar enlace de invitación</button><h2>${mode === "team" ? "2 vs. 2" : "Todos contra todos"} · ${goal} ⭐</h2>${seats.map((s, i) => `<div class="player">${mode === "team" ? (i % 2 ? "🔴" : "🔵") : i + 1 + "."} <b>${esc(s.name)}</b> ${i === me ? "(tú)" : ""} · ${characters.find((c) => c.id === s.char).n}</div>`).join("")}${me === 0 ? `<button id="start" class="primary" ${ready ? "" : "disabled"}>Empezar partida</button>` : "<p>El anfitrión iniciará la partida.</p>"}${ready ? "" : `<small>Se necesitan ${mode === "team" ? 4 : 2} jugadores como mínimo.</small>`}</section>`;
  } else {
    const s = room.state;
    core.load(
      s,
      ["actions", "missions", "table"].includes(b.tab) ? b.tab : "hand",
    );
    const actor = () =>
      s.phase === "reaction"
        ? s.pending.reactor
        : ["trade", "favor"].includes(s.phase)
          ? s.pending.target
          : s.active;
    core.show();
    if (op === "move") {
      check(actor() === me && s.phase !== "end", "Espera tu turno.");
      try {
        act(b.action);
      } catch {
        check(false);
      }
      if (s.phase === "gate") core.show();
    }
    waiting = actor() !== me && s.phase !== "end";
    const p = s.players[me];
    body = waiting
      ? `<section class="panel stack"><span class="eyebrow">Ronda ${s.round}</span><h2>${s.phase === "turn" ? "Turno de" : "Esperando respuesta de"} ${esc(s.players[actor()].name)}</h2>${core.roster()}<h3>Tu mano</h3><div>${p.hand.map((id) => `<span class="pill">${esc(core.cards[id].n)}</span>`).join(" ")}</div><h3>Últimas jugadas</h3>${s.log
          .slice(0, 6)
          .map((t) => `<small>${esc(t)}</small>`)
          .join("")}</section>`
      : html().replace(
          /<button data-act="(audio|lock)"[^>]*>.*?<\/button>/g,
          "",
        );
  }
  if (previous !== JSON.stringify(room)) {
    version = await sync(code, version, room);
    check(version, "La mesa cambió. Vuelve a intentarlo.");
  }
  return {
    code,
    version,
    body,
    waiting,
    modal: modal(),
    message: notice.message,
    tab: core.section,
    name: seats[me].name,
    end: room.state?.phase === "end",
  };
};
