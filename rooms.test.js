const test = require("node:test");
const assert = require("node:assert/strict");
const handle = require("./lib/rooms");
const { cards } = require("./lib/engine")().core;
async function setup(mode = "ffa") {
  let row, code;
  const db = async (c, v, d) => {
    if (!d) return structuredClone(row);
    if (v !== (row?.version || 0)) return null;
    row = { version: v + 1, data: structuredClone(d) };
    return row.version;
  };
  async function call(i, op, params = {}) {
    const result = await handle(
      {
        op,
        mode,
        code,
        name: "Jugador " + i,
        char: "abuela",
        goal: 10,
        version: row?.version,
        token: String(i).repeat(64),
        ...params,
      },
      db,
    );
    code = result.code;
    return result;
  }
  const move = (i, act, params = {}, tab = "hand") =>
    call(i, "move", { tab, action: { act, ...params } });
  await call(1, "create");
  await call(2, "join");
  return { call, move, state: () => row.data.state };
}
test("Solo el anfitrión inicia y cada jugador recibe su vista", async () => {
  const { call, move } = await setup();
  await assert.rejects(call(2, "start"));
  const host = await call(1, "start");
  assert.match(host.body, /Tu mano/);
  const guest = await call(2, "view");
  assert.doesNotMatch(
    JSON.stringify(guest),
    /data-act="play"|missionDeck|secretDone|1111111111/,
  );
  await assert.rejects(move(2, "finish"));
  await assert.rejects(call(3, "join"));
  await assert.rejects(
    call(1, "move", { version: 1, action: { act: "finish" } }),
  );
  await assert.rejects(
    move(
      1,
      "gather",
      { confirm: true, values: { resource: "999" } },
      "actions",
    ),
  );
});
test("Negociación y cambio de turno", async () => {
  const { call, move, state } = await setup();
  await call(1, "start");
  state().groups.forEach((g) => g.r.fill(3));
  await move(
    1,
    "trade",
    {
      confirm: true,
      values: {
        target: "1",
        offer: "r0",
        request: "r1",
        offerN: "1",
        requestN: "1",
      },
    },
    "actions",
  );
  await assert.rejects(move(1, "acceptTrade"));
  await move(2, "acceptTrade");
  assert.deepEqual(state().groups[0].r.slice(0, 2), [2, 4]);
  state().players[0].hand.length = 6;
  await move(1, "finish");
  assert.equal(state().active, 1);
});
test("En equipos responde primero el objetivo y luego su compañero", async () => {
  const { call, move, state } = await setup("team");
  await assert.rejects(call(1, "start"));
  await call(3, "join");
  await call(4, "join");
  await call(1, "start");
  const s = state();
  s.players[0].hand = [Object.values(cards).find((c) => c.t === "attack").id];
  s.players[0].live.offline = 0;
  s.event = "pollo";
  await move(1, "play", { i: "0", confirm: true, values: { target: "1" } });
  await move(2, "passReaction");
  assert.equal(state().pending.reactor, 3);
  await move(4, "passReaction");
  assert.equal(state().phase, "turn");
});
