const test = require("node:test");
const assert = require("node:assert/strict");
const { score, best, price } = require("./lib/rules");
const {
  start,
  move,
  advance,
  roll,
  keep,
  orders,
  resolve,
} = require("./lib/engine");
const handle = require("./lib/rooms");
const memory = require("./lib/memory");
const seats = Array.from({ length: 10 }, (_, i) => ({
  name: "P" + i,
  bot: false,
}));
test("Farkle: all combinations and exact selections", () => {
  for (const [ds, v] of Object.entries({
    1: 100,
    5: 50,
    111: 300,
    222: 200,
    33315: 450,
    4444: 1000,
    55555: 2000,
    666666: 3000,
    214356: 1500,
    112244: 1500,
    333355: 1500,
    666111: 2500,
    244651: 0,
    223346: 0,
  })) {
    assert.equal(score([...ds].map(Number)), v, ds);
  }
  assert.equal(best([2, 2, 3, 3, 6, 4]).points, 0);
  assert.equal(best([2, 2, 2, 5, 1, 3]).points, 350);
});
test("hot dice, invalid picks, bonus and bust", () => {
  const s = start(seats, false, 0),
    p = s.players[0];
  roll(s, p, 0, [1, 2, 3, 4, 5, 6]);
  assert.ok(p.shop && p.attack);
  assert.throws(() => keep(s, p, [0, 0], false, 1));
  keep(s, p, [0, 1, 2, 3, 4, 5], false, 1);
  assert.equal(p.count, 6);
  assert.equal(p.pot, 1500);
  s.event = { kind: "bust", reward: "both" };
  p.attack = false;
  roll(s, p, 2, [2, 2, 3, 3, 4, 6]);
  assert.equal(p.money, 500);
  assert.ok(p.bust && p.attack);
});
test("timers cannot be extended by polling", () => {
  const s = start(seats, false, 0),
    p = s.players[0];
  s.attack = [1, 2];
  roll(s, p, 12000, [1, 1, 2, 2, 3, 4]);
  p.luck = 1;
  advance(s, 30000);
  assert.equal(p.stage, "pick");
  advance(s, 32000);
  assert.equal(p.earned, 240);
  advance(s, 52000);
  assert.equal(s.phase, "result");
  advance(s, 58000);
  assert.equal(s.round, 2);
});
test("partners, simultaneous shields, focus and shared elimination", () => {
  const s = start(seats.slice(0, 4), true, 0);
  for (const p of s.players) {
    p.attack = p.shop = true;
    p.stage = "ready";
  }
  orders(s, 0);
  const act = (i, action, target) =>
    move(s, i, { round: 1, phase: "action", action, target }, 1);
  assert.throws(() => act(0, "attack", 1));
  act(0, "attack", 2);
  act(1, "attack", 2);
  act(3, "cover");
  act(2, "pass");
  assert.equal(s.players[2].hp, 65);
  assert.equal(price(s.players[3]), 300);
  s.players[2].hp = 10;
  s.players[3].plan = null;
  resolve(s, 2);
  assert.deepEqual(s.winners, ["P0", "P1"]);
});
function client(db) {
  const ctx = { token: "", ip: "local", cookie: (v) => (ctx.token = v) };
  return (op, data = {}) => handle({ ...data, op }, db, ctx);
}
test("auth required, logout, registration uniqueness, practice excluded", async () => {
  const db = memory(),
    send = client(db);
  await assert.rejects(send("create"));
  const data = { name: "Ana", password: "abc12345" };
  await send("register", data);
  await assert.rejects(send("register", { ...data, name: "ana" }));
  await send("logout");
  await assert.rejects(send("create"));
  await assert.rejects(send("login", { ...data, password: "wrongpass" }));
  await send("login", data);
  assert.equal((await send("session")).name, "Ana");
  const practice = await send("create", {
    practice: true,
    guest: "a".repeat(64),
    team: true,
    count: 10,
  });
  assert.equal(practice.seats.length, 10);
  assert.deepEqual((await send("ranking")).ranking, []);
});
test("ten players, concurrent moves and exactly-once ranking for both teammates", async () => {
  const db = memory();
  const send = seats.map(() => client(db));
  for (let i = 0; i < 10; i++)
    await send[i]("register", { name: "Test" + i, password: "secret-pass" });
  const { code } = await send[0]("create", { team: true });
  for (const c of send.slice(1)) await c("join", { code });
  const v = await send[0]("start", { code });
  assert.equal(v.state.players.length, 10);
  assert.ok(!JSON.stringify(v).includes("password"));
  await Promise.all(
    send.map((c) =>
      c("move", {
        code,
        phase: "dice",
        stage: "roll",
        action: "roll",
        rolls: 0,
        round: 1,
      }),
    ),
  );
  const { row } = await db("read", { code });
  assert.ok(row.data.state.players.every((p) => p.rolls === 1));
  const s = row.data.state;
  s.phase = "action";
  s.until = 1;
  s.round = 6;
  s.players.forEach((p, i) => {
    p.hp = i < 2 ? 90 : 1;
    p.total = 100 * i;
    p.plan = null;
  });
  await db("write", {
    room: row.data,
    code,
    version: row.version,
    results: [],
  });
  await Promise.all(send.map((c) => c("poll", { code })));
  const { ranking } = await send[0]("ranking", { sort: "points" });
  assert.equal(ranking.length, 10);
  assert.ok(ranking.every((p) => p.games === 1));
  assert.equal(ranking[0].points, 900);
  assert.equal(
    ranking.reduce((n, p) => n + p.team_wins, 0),
    2,
  );
});
test("ended online games require all votes and do not award a second win", async () => {
  const db = memory(),
    a = client(db),
    b = client(db);
  await a("register", { name: "PlayerA", password: "testtest" });
  await b("register", { name: "PlayerB", password: "testtest" });
  const { code } = await a("create");
  await b("join", { code });
  await a("start", { code });
  const { row } = await db("read", { code });
  const s = row.data.state;
  s.phase = "action";
  s.until = 1;
  s.round = 6;
  s.players[1].hp = 1;
  await db("write", {
    room: row.data,
    code,
    version: row.version,
    results: [],
  });
  await a("poll", { code });
  assert.equal((await a("rematch", { code })).state.phase, "end");
  assert.equal((await b("rematch", { code })).state.phase, "dice");
  assert.equal((await a("ranking")).ranking[0].games, 1);
});
test("skip combat immediately when no player can act", () => {
  const s = start(seats.slice(0, 2), false, 0);
  s.attack = [1, 6];
  roll(s, s.players[0], 12000, [1, 1, 2, 2, 3, 4]);
  advance(s, 32000);
  assert.equal(s.players[0].earned, 200);
  assert.equal(s.phase, "result");
  assert.equal(s.until, 38000);
});
test("the top score event also rewards tied leaders but excludes zero", () => {
  const s = start(seats.slice(0, 3), false, 0);
  s.event = { kind: "top", reward: "attack" };
  for (const p of s.players) {
    p.earned = p.id === 2 ? 0 : 500;
    p.stage = "ready";
  }
  orders(s, 2000);
  assert.deepEqual(
    s.players.map((p) => p.attack),
    [true, true, false],
  );
});
