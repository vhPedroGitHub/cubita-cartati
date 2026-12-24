const { randomInt } = require("node:crypto");
const {
  score,
  best,
  items,
  price,
  damage,
  bank,
  mate,
  storm,
  allowed,
  eventText,
} = require("./rules");
function check(ok, message = "Acción no válida.") {
  if (!ok) throw Object.assign(Error(message), { public: true });
}
const pick = (arr) => arr[randomInt(arr.length)];
const live = (s) => s.players.filter((p) => p.hp > 0);
const nowRoll = (n) => Array.from({ length: n }, () => randomInt(1, 7));
function start(seats, team, now) {
  const faces = [2, 3, 4, 6];
  const s = {
    team,
    round: 0,
    log: [],
    shop: [5, ...faces.splice(randomInt(4), 1)],
    attack: [1, pick(faces)],
    players: seats.map(({ name, bot }, id) => ({
      id,
      name,
      bot,
      team: team ? Math.floor(id / 2) : id,
      hp: 100,
      money: 500,
      sword: 0,
      luck: 0,
      armor: 0,
      shield: 0,
    })),
  };
  begin(s, now);
  return s;
}
function log(s, msg) {
  s.log.unshift(msg);
  s.log.length = Math.min(s.log.length, 60);
}
function begin(s, now) {
  s.round++;
  s.phase = "dice";
  s.event = {
    kind: s.round === 1 ? "min" : pick(["min", "min", "min", "top", "bust"]),
    reward: s.round === 1 ? "both" : pick(["both", "both", "attack", "shop"]),
    min: randomInt(9, 21) * 50,
  };
  log(s, "Ronda " + s.round + " · " + eventText(s.event));
  for (const p of live(s)) {
    Object.assign(p, {
      stage: "roll",
      until: now + 30000,
      pot: 0,
      earned: 0,
      shop: false,
      attack: false,
      bust: false,
      dice: [],
      count: 6,
      rolls: 0,
      kept: [],
      plan: null,
    });
    if (p.bot) botRoll(s, p, now);
  }
}
function unlock(p, reward) {
  if (reward !== "shop") p.attack = true;
  if (reward !== "attack") p.shop = true;
}
function finish(s, p) {
  p.stage = "ready";
  p.until = 0;
  p.earned = bank(p, p.pot);
  p.total = (p.total || 0) + p.earned;
  p.money += p.earned;
  p.pot = 0;
  if (
    (s.event.kind === "min" && p.earned >= s.event.min) ||
    (s.event.kind === "bust" && p.bust)
  )
    unlock(p, s.event.reward);
}
function roll(s, p, now, dice = nowRoll(p.count)) {
  p.rolls++;
  p.dice = dice;
  for (const k of ["attack", "shop"])
    if (s[k].every((f) => dice.includes(f))) p[k] = true;
  if (!best(dice).points) {
    p.pot = 0;
    p.bust = true;
    finish(s, p);
  } else {
    p.stage = "pick";
    p.until = now + 20000;
  }
}
function keep(s, p, indices, stop, now) {
  check(
    Array.isArray(indices) &&
      indices.length <= 6 &&
      new Set(indices).size === indices.length &&
      indices.every((i) => Number.isInteger(i) && i >= 0 && i < p.dice.length),
  );
  const dice = indices.map((i) => p.dice[i]);
  const val = score(dice);
  check(val, "Aparta solo dados que puntúen juntos.");
  p.pot += val;
  p.kept.push(...dice);
  p.count = p.dice.length - dice.length || 6;
  if (p.count === 6) p.kept = [];
  if (stop) finish(s, p);
  else {
    p.stage = "roll";
    p.dice = [];
    p.until = now + 30000;
  }
}
function botRoll(s, p, now) {
  while (p.stage === "roll") {
    roll(s, p, now);
    if (p.stage === "pick") {
      const { points, indices } = best(p.dice);
      const remaining = p.dice.length - indices.length;
      keep(
        s,
        p,
        indices,
        p.pot + points >= Math.max(450, s.event.min * 0.8) ||
          remaining === 1 ||
          p.rolls >= 5,
        now,
      );
    }
  }
}
function botPlan(s, p) {
  const enemies = live(s).filter((t) => allowed(s, p, "attack", t.id));
  if (enemies.length) {
    const t = pick(enemies);
    return { id: "attack", target: t.id };
  }
  const id = ["heal", "cover", "sword", "armor", "shield", "luck"].find((k) =>
    allowed(s, p, k),
  );
  return { id: id || "pass" };
}
function orders(s, now) {
  s.phase = "action";
  s.until = now + 20000;
  const list = live(s);
  const max = Math.max(...list.map((p) => p.earned));
  for (const p of list) {
    if (s.event.kind === "top" && max > 0 && p.earned === max)
      unlock(p, s.event.reward);
    if (p.bot) p.plan = botPlan(s, p);
    else if (
      !Object.keys(items).some((k) => allowed(s, p, k)) &&
      !list.some((t) => allowed(s, p, "attack", t.id))
    )
      p.plan = { id: "pass" };
  }
}
function resolve(s, now) {
  const list = live(s);
  const reports = [];
  const note = (t) => {
    reports.push(t);
    log(s, t);
  };
  // Lock prices before any upgrades affect the target.
  for (const p of list) {
    const { id, target } = p.plan || { id: "pass" };
    if (id === "attack") p.money -= price(s.players[target]);
    else if (id !== "pass") p.money -= items[id][1];
  }
  const addShield = (p, n) => (p.shield = Math.min(40, p.shield + n));
  for (const p of list) {
    const id = p.plan?.id;
    if (!Object.hasOwn(items, id)) continue;
    if (id === "heal") p.hp = Math.min(100, p.hp + 22);
    else if (id === "shield") addShield(p, 20);
    else if (id === "cover") {
      addShield(p, 10);
      addShield(mate(s, p), 25);
    } else p[id]++;
    note(p.name + " compró " + items[id][0]);
  }
  for (const p of list) {
    if (p.plan?.id !== "attack") continue;
    const t = s.players[p.plan.target],
      partner = mate(s, p);
    const duo = partner?.plan?.id === "attack" && partner.plan.target === t.id;
    const hit = damage(p, t) + (duo ? 6 : 0);
    const blocked = Math.min(t.shield, hit);
    t.shield -= blocked;
    t.hp = Math.max(0, t.hp - hit + blocked);
    note(
      p.name +
        " → " +
        t.name +
        " · −" +
        (hit - blocked) +
        " vida" +
        (blocked ? " · " + blocked + " bloqueado" : "") +
        (duo ? " · ataque dúo" : ""),
    );
  }
  const fire = storm(s.round);
  if (fire) {
    note("Tormenta · −" + fire + " de vida a todos");
    for (const p of list) p.hp = Math.max(0, p.hp - fire);
  }
  for (const p of list) {
    if (!p.hp) {
      const partner = mate(s, p);
      if (partner) partner.hp = 0;
    }
  }
  const fallen = list.filter((p) => !p.hp);
  if (fallen.length) note("Fuera · " + fallen.map((p) => p.name).join(", "));
  s.reports = reports;
  const teams = new Set(live(s).map((p) => p.team));
  if (teams.size <= 1) {
    s.phase = "end";
    s.winners = live(s).map((p) => p.name);
    s.until = 0;
  } else {
    s.phase = "result";
    s.until = now + 6000;
    for (const p of live(s)) p.next = false;
  }
}
function advance(s, now) {
  if (s.phase === "dice") {
    for (const p of live(s)) {
      if (!p.until || now < p.until) continue;
      if (p.stage === "pick") keep(s, p, best(p.dice).indices, true, now);
      else finish(s, p);
    }
    if (live(s).every((p) => p.stage === "ready")) orders(s, now);
  }
  if (s.phase === "action" && (now >= s.until || live(s).every((p) => p.plan)))
    resolve(s, now);
  if (
    s.phase === "result" &&
    (now >= s.until || live(s).every((p) => p.bot || p.next))
  )
    begin(s, now);
}
function move(s, i, b, now) {
  const p = s.players[i];
  check(
    p.hp > 0 && s.round === b.round && b.phase === s.phase,
    "La ronda cambió.",
  );
  if (s.phase === "dice") {
    check(p.rolls === b.rolls && p.stage === b.stage, "La tirada cambió.");
    if (b.action === "roll" && p.stage === "roll") roll(s, p, now);
    else {
      check(p.stage === "pick" && ["bank", "keep"].includes(b.action));
      keep(s, p, b.picks, b.action === "bank", now);
    }
  } else if (s.phase === "action") {
    check(
      !p.plan &&
        typeof b.action === "string" &&
        allowed(s, p, b.action, b.target),
    );
    p.plan = { id: b.action, target: b.action === "attack" ? b.target : null };
  } else {
    check(s.phase === "result" && b.action === "next");
    p.next = true;
  }
  advance(s, now);
}
module.exports = { start, move, advance, check, roll, keep, orders, resolve };
