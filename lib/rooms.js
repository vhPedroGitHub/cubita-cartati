const {
  randomBytes,
  createHash,
  scrypt,
  timingSafeEqual,
} = require("node:crypto");
const { promisify } = require("node:util");
const { start, move, advance, check, settings } = require("./engine");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const derive = (pass, salt) =>
  promisify(scrypt)(pass, salt, 64, { N: 32768, r: 8, p: 2, maxmem: 67108864 });
async function auth(b, db, ctx) {
  const name =
    typeof b.name === "string" ? b.name.trim().normalize("NFKC") : "";
  check(
    /^[\p{L}0-9][\p{L}\p{M}0-9 ._-]{2,17}$/u.test(name),
    "Usa entre 3 y 18 caracteres. Empieza con letra o número.",
  );
  check(
    typeof b.password === "string" &&
      b.password.length >= 8 &&
      b.password.length <= 128,
    "Usa entre 8 y 128 caracteres en la contraseña.",
  );
  const login = name.toLowerCase();
  check(
    (await db("limit", { bucket: digest("auth:" + ctx.ip) })) <= 45,
    "Demasiados intentos. Espera 10 minutos.",
  );
  const token = randomBytes(32).toString("hex");
  const payload = { digest: digest(token), old: digest(ctx.token) };
  if (b.op === "register") {
    const salt = randomBytes(16).toString("hex");
    const hash = salt + ":" + (await derive(b.password, salt)).toString("hex");
    Object.assign(payload, { name, login, hash });
  } else {
    const row = await db("password", { login });
    const [salt, hash] = row
      ? row.hash.split(":")
      : ["0".repeat(32), "0".repeat(128)];
    const valid = timingSafeEqual(
      await derive(b.password, salt),
      Buffer.from(hash, "hex"),
    );
    check(valid && row, "Nombre o contraseña incorrectos.");
    payload.id = row.id;
  }
  const saved = await db(b.op, payload);
  check(saved, "Ese nombre ya está en uso.");
  ctx.cookie(token);
  return { name: saved };
}
function view(room, me, code, version, now) {
  const { team, seats, state, practice } = room;
  const players = state?.players.map(({ orders = [], plan, ...p }) => {
    const attack = orders.find((o) => o.id === "attack");
    return {
      ...p,
      orders: p.id === me ? orders : [],
      aim:
        team && p.team === state.players[me].team && attack
          ? state.players[attack.target].name
          : null,
    };
  });
  return {
    code,
    version,
    now,
    me,
    team,
    practice,
    config: room.config || settings(),
    seats: seats.map(({ name, bot }) => ({ name, bot })),
    state: state ? { ...state, players } : null,
  };
}
async function handle(b, db, ctx) {
  check(b && typeof b === "object");
  const { op } = b;
  if (["register", "login"].includes(op)) return auth(b, db, ctx);
  const key = digest(ctx.token);
  if (op === "logout") {
    await db("logout", { digest: key });
    ctx.cookie("");
    return {};
  }
  if (op === "ranking")
    return {
      ranking: await db("ranking", {
        sort: ["wins", "points", "team_wins"].includes(b.sort)
          ? b.sort
          : "wins",
      }),
    };
  if (op === "session")
    return { name: (await db("read", { digest: key })).user?.name };
  const creating = op === "create";
  const code = creating ? randomBytes(4).toString("hex").toUpperCase() : b.code;
  check(
    typeof code === "string" && /^[A-F0-9]{8}$/.test(code),
    "Revisa el código de 8 caracteres.",
  );
  if (creating)
    check(
      (await db("limit", { bucket: digest("create:" + ctx.ip) })) <= 60,
      "Demasiadas salas. Espera unos minutos.",
    );
  for (let retry = 0; retry < 20; retry++) {
    const { row, user } = await db("read", {
      digest: key,
      code: creating ? null : code,
    });
    check(creating || row, "La sala no existe o ya caducó.");
    const version = row?.version || 0;
    const room = creating
      ? {
          practice: b.practice === true,
          team: b.team === true,
          seats: [],
          config: settings(b.config),
          state: null,
        }
      : row.data;
    const { practice, team, seats, state } = room;
    check(practice || user, "Inicia sesión para jugar en línea.");
    if (practice)
      check(typeof b.guest === "string" && /^[a-f0-9]{64}$/.test(b.guest));
    const id = practice ? digest(b.guest) : user.id;
    let me = seats.findIndex((p) => p.id === id);
    const before = JSON.stringify(room);
    const now = Date.now();
    if (me === -1 && (creating || op === "join")) {
      check((!state && !practice) || creating, "La partida ya empezó.");
      check(seats.length < 10, "Sala llena.");
      me =
        seats.push({ id, name: practice ? "Tú" : user.name, bot: false }) - 1;
    }
    check(me >= 0, "Entra con la cuenta que usaste para unirte.");
    if (practice && creating) {
      const names = [
        "Vega",
        "Atlas",
        "Nox",
        "Luna",
        "Milo",
        "Axel",
        "Iris",
        "Zeta",
        "Kai",
      ];
      const count =
        Number.isInteger(b.count) &&
        b.count >= 2 &&
        b.count <= 10 &&
        (!team || (b.count >= 4 && b.count % 2 === 0))
          ? b.count
          : 4;
      for (const name of names.slice(0, count - 1))
        seats.push({ name, bot: true });
    }
    if (op === "configure") {
      check(
        me === 0 && !state,
        "Solo el anfitrión puede cambiar los ajustes antes de empezar.",
      );
      room.config = settings(b.config);
    }
    if (op === "leave") {
      check(!state);
      seats.splice(me, 1);
    }
    if (op === "swap") {
      check(
        !state &&
          team &&
          me === 0 &&
          Number.isInteger(b.index) &&
          b.index > 0 &&
          b.index < seats.length,
      );
      const k = b.index;
      [seats[k - 1], seats[k]] = [seats[k], seats[k - 1]];
      // Host remains in slot zero.
      check(k > 1);
    }
    if (op === "rematch" && !practice) {
      check(state?.phase === "end");
      state.again ||= [];
      if (!state.again.includes(me)) state.again.push(me);
      if (state.again.length === seats.length)
        room.state = start(seats, team, now, room.config);
    } else if (op === "start" || op === "rematch" || (practice && creating)) {
      check(me === 0 && (op === "rematch" ? state?.phase === "end" : !state));
      check(
        seats.length >= 2 &&
          (!team || (seats.length >= 4 && seats.length % 2 === 0)),
        "Faltan jugadores para completar las parejas.",
      );
      room.state = start(seats, team, now, room.config);
    } else if (state && state.phase !== "end") {
      advance(state, now);
      // The last dice roll may occur while someone else's order is in flight.
      const combat =
        state.phase === "action" && b.phase === "dice" && b.stage === "act";
      if (
        op === "move" &&
        b.round === state.round &&
        (state.phase === b.phase || combat) &&
        (state.phase === "result" || state.players[me].stage === b.stage)
      )
        move(state, me, b, now);
    }
    if (before === JSON.stringify(room)) {
      if (op === "poll" && b.version === version) return { same: true, now };
      return view(room, me, code, version, now);
    }
    const results =
      state?.phase === "end" &&
      op !== "rematch" &&
      room.state?.phase === "end" &&
      !practice
        ? room.state.players
            .map((p) => ({
              id: seats[p.id].id,
              points: p.total || 0,
              won: +!!p.hp,
              teamWon: +(team && !!p.hp),
            }))
            .sort((a, b) => a.id.localeCompare(b.id))
        : [];
    const updated = await db("write", { code, room, version, results });
    if (updated)
      return op === "leave" ? {} : view(room, me, code, updated, now);
    check(!creating, "Vuelve a crear la sala.");
  }
  check(false, "La sala está ocupada. Inténtalo otra vez.");
}
module.exports = handle;
