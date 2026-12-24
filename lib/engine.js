const { randomInt } = require("node:crypto");
const {
  score,
  best,
  items,
  balance,
  defaults,
  limits,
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
function settings(input = {}) {
  check(input && typeof input === "object" && !Array.isArray(input));
  const config = { ...defaults };
  for (const [k, v] of Object.entries(input)) {
    check(Object.hasOwn(defaults, k));
    const range = limits[k];
    check(
      range
        ? Number.isInteger(v) && v >= range[1] && v <= range[2]
        : typeof v === "boolean",
      "Revisa los ajustes de la sala.",
    );
    config[k] = v;
  }
  return config;
}
function combination(first, previous) {
  const options = [2, 3, 4, 6];
  const count = pick([2, 2, 3, 4]);
  const faces = [first];
  while (faces.length < count)
    faces.push(...options.splice(randomInt(options.length), 1));
  faces.sort();
  if (previous && faces.join() === previous.join()) {
    faces[faces.indexOf(faces.find((f) => f !== first))] = pick(options);
  }
  return faces.sort();
}
function start(seats, team, now, input) {
  const config = settings(input);
  const s = {
    team,
    round: 0,
    log: [],
    config,
    players: seats.map(({ name, bot }, id) => ({
      id,
      name,
      bot,
      team: team ? Math.floor(id / 2) : id,
      hp: config.hp,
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
  s.until = 0;
  s.shop = combination(5, s.shop);
  s.attack = combination(1, s.attack);
  s.event = {
    kind: s.round === 1 ? "min" : pick(["min", "min", "min", "top", "bust"]),
    reward: s.round === 1 ? "both" : pick(["both", "both", "attack", "shop"]),
    min: randomInt(9, 21) * 50,
  };
  log(s, "Ronda " + s.round + " · " + eventText(s.event, s.config));
  for (const p of live(s)) {
    Object.assign(p, {
      stage: "roll",
      until: now + s.config.roll * 1000,
      pot: 0,
      earned: 0,
      shop: false,
      attack: false,
      bust: false,
      dice: [],
      count: 6,
      rolls: 0,
      kept: [],
      orders: [],
      closed: false,
    });
  }
  for (const p of live(s)) if (p.bot) botRoll(s, p, now);
}
function unlock(p, reward) {
  if (reward !== "shop") p.attack = true;
  if (reward !== "attack") p.shop = true;
}
function finish(s, p, now) {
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
  offer(s, p, now);
}
function roll(s, p, now, dice = nowRoll(p.count)) {
  p.rolls++;
  p.dice = dice;
  for (const k of ["attack", "shop"])
    if (s[k].every((f) => dice.includes(f))) p[k] = true;
  if (!best(dice).points) {
    p.pot = 0;
    p.bust = true;
    finish(s, p, now);
  } else {
    p.stage = "pick";
    p.until = now + s.config.pick * 1000;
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
  if (stop) finish(s, p, now);
  else {
    p.stage = "roll";
    p.dice = [];
    p.until = now + s.config.roll * 1000;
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
function close(p) {
  p.stage = "ready";
  p.until = 0;
  p.closed = true;
}
// Actions are private reservations. Damage and inventory change together at resolution.
function offer(s, p, now) {
  if (p.bot) {
    while (true) {
      const choice = botPlan(s, p);
      if (choice.id === "pass") break;
      p.orders.push(choice);
    }
    close(p);
    return;
  }
  if (
    !Object.keys(items).some((k) => allowed(s, p, k)) &&
    !live(s).some((t) => allowed(s, p, "attack", t.id))
  )
    return close(p);
  p.stage = "act";
  p.closed = false;
  p.until = now + s.config.action * 1000;
}
function orders(s, now) {
  s.phase = "action";
  const list = live(s);
  const max = Math.max(...list.map((p) => p.earned));
  for (const p of list) {
    const wasAttack = p.attack,
      wasShop = p.shop;
    if (s.event.kind === "top" && max > 0 && p.earned === max)
      unlock(p, s.event.reward);
    const bonus =
      (!wasAttack &&
        p.attack &&
        list.some((t) => allowed(s, p, "attack", t.id))) ||
      (!wasShop && p.shop && Object.keys(items).some((k) => allowed(s, p, k)));
    // Only a newly available leader reward grants extra time.
    if (bonus || (!p.closed && p.stage === "ready")) offer(s, p, now);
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
  for (const p of list) p.money = balance(s, p);
  const attackOf = (p) => p?.orders.find((o) => o.id === "attack");
  const addShield = (p, n) => (p.shield = Math.min(40, p.shield + n));
  for (const p of list) {
    const id = p.orders.find((o) => o.id !== "attack")?.id;
    if (!Object.hasOwn(items, id)) continue;
    if (id === "heal") p.hp = Math.min(s.config.hp, p.hp + 22);
    else if (id === "shield") addShield(p, 20);
    else if (id === "cover") {
      addShield(p, 10);
      addShield(mate(s, p), 25);
    } else p[id]++;
    note(p.name + " compró " + items[id][0]);
  }
  for (const p of list) {
    if (!attackOf(p)) continue;
    const t = s.players[attackOf(p).target],
      partner = mate(s, p);
    const duo = attackOf(partner)?.target === t.id;
    const hit = damage(p, t, s.config) + (duo ? 6 : 0);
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
  const fire = storm(s.round, s.config);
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
    s.until = now + s.config.result * 1000;
    for (const p of live(s)) p.next = false;
  }
}
function advance(s, now) {
  // Accept rooms saved before individual action clocks were introduced.
  if (!s.config) {
    s.config = settings();
    for (const p of s.players) {
      p.orders = p.plan && p.plan.id !== "pass" ? [p.plan] : [];
      if (s.phase === "action") {
        if (p.plan) close(p);
        else {
          p.stage = "act";
          p.until = s.until;
        }
      } else if (p.stage === "ready" && p.hp) offer(s, p, now);
      delete p.plan;
    }
  }
  if (s.phase === "dice" || s.phase === "action") {
    const list = live(s);
    for (const p of list) {
      if (!p.until || now < p.until) continue;
      if (p.stage === "pick") keep(s, p, best(p.dice).indices, true, now);
      else if (p.stage === "roll") finish(s, p, now);
      else if (p.stage === "act") close(p);
    }
    if (
      s.phase === "dice" &&
      list.every((p) => p.stage === "ready" || p.stage === "act")
    )
      orders(s, now);
    if (s.phase === "action" && list.every((p) => p.stage === "ready"))
      resolve(s, now);
  }
  if (
    s.phase === "result" &&
    (now >= s.until || live(s).every((p) => p.bot || p.next))
  )
    begin(s, now);
}
function move(s, i, b, now) {
  const p = s.players[i];
  check(
    p.hp > 0 &&
      s.round === b.round &&
      (b.phase === s.phase ||
        (p.stage === "act" && b.phase === "dice" && s.phase === "action")),
    "La ronda cambió.",
  );
  if ((s.phase === "dice" || s.phase === "action") && p.stage === "act") {
    check(typeof b.action === "string" && allowed(s, p, b.action, b.target));
    if (b.action === "pass") close(p);
    else {
      p.orders.push({
        id: b.action,
        target: b.action === "attack" ? b.target : null,
      });
      offer(s, p, now);
    }
  } else if (s.phase === "dice") {
    check(p.rolls === b.rolls && p.stage === b.stage, "La tirada cambió.");
    if (b.action === "roll" && p.stage === "roll") roll(s, p, now);
    else {
      check(p.stage === "pick" && ["bank", "keep"].includes(b.action));
      keep(s, p, b.picks, b.action === "bank", now);
    }
  } else {
    check(s.phase === "result" && b.action === "next");
    p.next = true;
  }
  advance(s, now);
}
module.exports = {
  settings,
  start,
  move,
  advance,
  check,
  roll,
  keep,
  orders,
  resolve,
};
