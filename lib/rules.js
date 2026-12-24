// Shared by the UI and authoritative server. A selection must score in full.
const scoreRows = [
  ["Un 1 / un 5", "100 / 50"],
  ["Tres unos", "300"],
  ["Trío del 2 al 6", "cara × 100"],
  ["4 / 5 / 6 iguales", "1000 / 2000 / 3000"],
  ["Escalera del 1 al 6", "1500"],
  ["Tres pares o cuatro y un par", "1500"],
  ["Dos tríos", "2500"],
];
function score(dice) {
  const counts = Array(6).fill(0);
  for (const d of dice) counts[d - 1]++;
  const key = counts.filter(Boolean).sort().join("");
  if (key === "111111" || key === "222" || key === "24") return 1500;
  if (key === "33") return 2500;
  let sum = 0;
  for (let i = 0; i < 6; i++) {
    const n = counts[i];
    if (n >= 4) sum += (n - 3) * 1000;
    else if (n === 3) sum += i === 0 ? 300 : (i + 1) * 100;
    else if (i === 0 || i === 4) sum += n * (i === 0 ? 100 : 50);
    else if (n) return 0;
  }
  return sum;
}
function best(dice) {
  let points = 0,
    indices = [];
  for (let m = 1; m < 1 << dice.length; m++) {
    const picks = dice.map((_, i) => i).filter((i) => m & (1 << i));
    const val = score(picks.map((i) => dice[i]));
    if (val > points) {
      points = val;
      indices = picks;
    }
  }
  return { points, indices };
}
const defaults = Object.freeze({
  hp: 100,
  damage: 24,
  roll: 30,
  pick: 20,
  action: 20,
  result: 6,
  storm: true,
  dual: false,
});
const limits = {
  hp: ["Vida inicial", 25, 500],
  damage: ["Daño base", 10, 100],
  roll: ["Lanzar (s)", 5, 120],
  pick: ["Elegir dados (s)", 5, 120],
  action: ["Cada acción (s)", 5, 120],
  result: ["Resumen (s)", 3, 30],
};
const items = {
  sword: ["Filo", 450, "+25 % de daño por nivel", 3],
  luck: ["Fortuna", 400, "+20 % al guardar por nivel", 3],
  armor: ["Coraza", 500, "−4 de daño por golpe y +100 al coste de atacarte", 2],
  shield: ["Escudo", 250, "Absorbe 20 de daño. Hasta 40 en total."],
  heal: [
    "Botiquín",
    350,
    "Recupera hasta 22 de vida sin superar la vida inicial.",
  ],
  cover: ["Cobertura", 250, "Tu pareja gana 25 de escudo y tú 10."],
};
const power = (p, config) => Math.round(config.damage * (1 + p.sword * 0.25));
const price = (t) => 250 + 100 * t.armor + 50 * Math.ceil(t.shield / 20);
const damage = (p, t, config = defaults) => power(p, config) - 4 * t.armor;
function balance(s, p) {
  return (p.orders || []).reduce(
    (left, o) =>
      left - (o.id === "attack" ? price(s.players[o.target]) : items[o.id][1]),
    p.money,
  );
}
const bank = (p, v) => Math.round(v * (1 + 0.2 * p.luck));
const mate = (s, p) =>
  s.team ? s.players.find((t) => t.id !== p.id && t.team === p.team) : null;
const storm = (r, config = defaults) =>
  config.storm ? Math.min(config.hp, Math.max(0, (r - 5) * 5)) : 0;
function allowed(s, p, id, target) {
  if (!p.hp) return false;
  if (id === "pass") return true;
  const config = s.config || defaults;
  const used = p.orders || [];
  if (
    used.length &&
    (!config.dual ||
      used.some((o) => (o.id === "attack") === (id === "attack")))
  )
    return false;
  const money = balance(s, p);
  if (id === "attack") {
    const t = s.players.find((x) => x.id === target);
    return !!(p.attack && t?.hp && t.team !== p.team && money >= price(t));
  }
  if (!Object.hasOwn(items, id) || !p.shop || money < items[id][1])
    return false;
  if (id === "heal") return p.hp < config.hp;
  if (id === "shield") return p.shield < 40;
  if (id === "cover")
    return s.team && (mate(s, p).shield < 40 || p.shield < 40);
  return p[id] < items[id][3];
}
function eventText(e, config = defaults) {
  const reward = {
    shop: "comprar",
    attack: "atacar",
    both: config.dual ? "comprar y atacar" : "comprar o atacar",
  }[e.reward];
  if (e.kind === "bust") return "Un farkle te permite " + reward;
  if (e.kind === "top") return "Quien más guarde podrá " + reward;
  return "Guarda " + e.min + " pts o más para " + reward;
}
module.exports = {
  defaults,
  limits,
  balance,
  scoreRows,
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
};
