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
  s.players[3].orders = [];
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
  for (const p of s.players) {
    p.stage = "act";
    p.until = 1;
    p.orders = [];
  }
  s.round = 6;
  s.players.forEach((p, i) => {
    p.hp = i < 2 ? 90 : 1;
    p.total = 100 * i;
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
  for (const p of s.players) {
    p.stage = "act";
    p.until = 1;
    p.orders = [];
  }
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
const { balance, allowed } = require("./lib/rules");
function bankRoll(s, index, now, dice = [1, 2, 3, 4, 5, 6]) {
  const p = s.players[index];
  roll(s, p, now, dice);
  keep(s, p, best(dice).indices, true, now + 1);
  advance(s, now + 1);
}
function decide(s, i, action, now, target, phase = s.phase) {
  move(s, i, { round: s.round, phase, stage: "act", action, target }, now);
}
test("host config is validated, shared, locked after start and survives a replay", async () => {
  const db = memory(),
    host = client(db),
    guest = client(db);
  await host("register", { name: "Uno", password: "12345678" });
  await guest("register", { name: "Dos", password: "12345678" });
  for (const config of [
    { roll: 0 },
    { hp: NaN },
    { result: 1 },
    { action: 999 },
    { storm: 1 },
    { dual: "false" },
    { hp: 30.4 },
    { admin: true },
  ])
    await assert.rejects(host("create", { config }));
  const { code } = await host("create", { config: { hp: 50 } });
  const lobby = await guest("join", { code });
  assert.equal(lobby.config.hp, 50);
  await assert.rejects(guest("configure", { code, config: { hp: 200 } }));
  const config = {
    hp: 175,
    damage: 51,
    storm: false,
    dual: true,
    roll: 45,
    pick: 26,
    action: 9,
    result: 4,
  };
  await host("configure", { code, config });
  assert.deepEqual((await guest("poll", { code })).config, config);
  const v = await host("start", { code });
  assert.deepEqual(v.state.config, config);
  assert.equal(v.state.players[0].until - v.now, 45000);
  await assert.rejects(host("configure", { code, config: { hp: 40 } }));
  const { row } = await db("read", { code });
  row.data.state.phase = "end";
  await db("write", {
    code,
    room: row.data,
    version: row.version,
    results: [],
  });
  await host("rematch", { code });
  assert.deepEqual((await guest("rematch", { code })).state.config, config);
});
test("individual clocks and double action work before opponents finish", () => {
  for (const first of ["sword", "attack"]) {
    const s = start(seats.slice(0, 2), false, 0, {
      hp: 200,
      damage: 40,
      dual: true,
      action: 7,
      roll: 50,
      pick: 13,
      result: 4,
      storm: false,
    });
    const [a, b] = s.players;
    roll(s, a, 10, [1, 2, 3, 4, 5, 6]);
    assert.equal(a.until, 13010);
    keep(s, a, [0, 1, 2, 3, 4, 5], true, 20);
    assert.equal(a.stage, "act");
    assert.equal(a.until, 7020);
    decide(s, 0, first, 1500, 1);
    assert.equal(a.until, 8500);
    assert.equal(balance(s, a), first === "sword" ? 1550 : 1750);
    assert.throws(() => decide(s, 0, first, 1600, 1));
    decide(s, 0, first === "sword" ? "attack" : "sword", 2000, 1);
    assert.deepEqual(
      [a.stage, a.until, b.stage, b.hp],
      ["ready", 0, "roll", 200],
    );
    assert.equal(s.phase, "dice");
    advance(s, 50000);
    assert.equal(s.phase, "result");
    assert.equal(s.until, 54000);
    assert.equal(a.money, 1300);
    assert.equal(b.hp, 150);
  }
});
test("changing to combat never resets a pending decision or drops a simultaneous order", () => {
  const s = start(seats.slice(0, 2), false, 0);
  bankRoll(s, 0, 10);
  assert.equal(s.players[0].until, 20011);
  bankRoll(s, 1, 15000);
  assert.equal(s.phase, "action");
  assert.equal(s.players[0].until, 20011);
  decide(s, 0, "attack", 16000, 1, "dice");
  assert.equal(s.players[0].stage, "ready");
  assert.equal(s.players[1].until, 35001);
  advance(s, 35001);
  assert.equal(s.phase, "result");
  assert.equal(s.players[1].hp, 76);
});
test("second action can expire without losing the first, and remaining balance is enforced", () => {
  const s = start(seats.slice(0, 2), false, 0, { dual: true, action: 5 });
  bankRoll(s, 0, 1);
  decide(s, 0, "attack", 5, 1);
  advance(s, 5005);
  assert.equal(s.players[0].stage, "ready");
  assert.equal(s.players[1].stage, "roll");
  bankRoll(s, 1, 12000);
  s.players[1].money = 550;
  decide(s, 1, "luck", 13000);
  assert.equal(s.players[1].money, 150);
  assert.equal(s.players[1].hp, 76);
  assert.equal(s.phase, "result");
});
test("a delayed leading prize offers a fresh window for the unused permission", () => {
  const s = start(seats.slice(0, 2), false, 0, { dual: true, action: 6 });
  s.event = { kind: "top", reward: "shop" };
  s.attack = [1, 2];
  bankRoll(s, 0, 10, [1, 2, 2, 2, 3, 6]);
  decide(s, 0, "attack", 1000, 1);
  assert.equal(s.players[0].stage, "ready");
  advance(s, 30000);
  assert.equal(s.players[0].until, 36000);
  assert.equal(s.players[0].stage, "act");
  assert.equal(allowed(s, s.players[0], "attack", 1), false);
  decide(s, 0, "armor", 35000);
  assert.equal(s.players[0].armor, 1);
  assert.equal(s.players[1].hp, 76);
});
test("variable maximum life, healing, storm opt-out and armor", () => {
  for (const hp of [50, 250])
    for (const storm of [true, false]) {
      const s = start(seats.slice(0, 2), false, 0, { hp, storm, damage: 10 });
      s.round = 6;
      s.players[0].hp -= 5;
      s.players[0].armor = 2;
      bankRoll(s, 0, 1);
      bankRoll(s, 1, 2);
      decide(s, 0, "heal", 7);
      decide(s, 1, "attack", 8, 0);
      assert.equal(s.players[0].hp, hp - 2 - (storm ? 5 : 0));
      assert.equal(s.players[1].hp, hp - (storm ? 5 : 0));
      assert.equal(s.players[1].money, 1550);
    }
});
test("combinations rotate each round, use 2 to 4 distinct faces and require the whole roll", () => {
  const s = start(seats.slice(0, 2), false, 0, { storm: false });
  for (let i = 0; i < 20; i++) {
    const prior = [s.attack, s.shop];
    for (const combo of prior) {
      assert.ok(combo.length >= 2 && combo.length <= 4);
      assert.equal(new Set(combo).size, combo.length);
    }
    advance(s, s.players[0].until);
    advance(s, s.until);
    assert.notDeepEqual(prior[0], s.attack);
    assert.notDeepEqual(prior[1], s.shop);
  }
  s.attack = [1, 2, 3, 4];
  roll(s, s.players[0], 1, [1, 2, 3, 5, 6, 6]);
  assert.equal(s.players[0].attack, false);
  roll(s, s.players[1], 1, [1, 2, 3, 4, 6, 6]);
  assert.equal(s.players[1].attack, true);
});
