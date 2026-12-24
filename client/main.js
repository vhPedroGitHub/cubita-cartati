import {
  createElement,
  BookOpen,
  Trophy,
  UserRound,
  UsersRound,
  Heart,
  Shield,
  Plus,
  ArrowRight,
  LogIn,
  Bot,
  X,
  Check,
  Copy,
  ChevronUp,
  ChevronRight,
  Coins,
  Swords,
  Dices,
  Target,
  Clock3,
  House,
  Flame,
  ScrollText,
  ShoppingBag,
  Lock,
  ArrowLeft,
  Handshake,
  Medal,
  Zap,
  RotateCcw,
  Crosshair,
  SlidersHorizontal,
} from "lucide";
import { showDice } from "./dice";
import {
  scoreRows,
  defaults,
  limits,
  balance,
  score,
  best,
  items,
  price,
  damage,
  bank,
  storm,
  allowed,
  eventText,
} from "../lib/rules";
const $ = (q) => document.querySelector(q);
const icon = (i) => createElement(i).outerHTML;
const main = $("#main"),
  modal = $("dialog");
const invite = new URLSearchParams(location.search).get("s")?.toUpperCase();
const guest = (localStorage.ut_guest ||= Array.from(
  crypto.getRandomValues(new Uint8Array(32)),
  (x) => x.toString(16).padStart(2, "0"),
).join(""));
let name = "",
  room = null,
  offset = 0,
  busy = false,
  polling = false,
  animatingUntil = 0,
  toastTimer,
  pending = "",
  selected = [],
  throwKey = "",
  tab = "",
  roundKey = "",
  lastSort = "wins",
  chosenTeam = false;
function btn(cmd, label, ico, cls = "", attrs = "") {
  return `<button type="button" class="${cls}" data-cmd="${cmd}" ${attrs}>${ico ? icon(ico) : ""}${label}</button>`;
}
const fmt = (n) => n.toLocaleString("es-ES");
function toast(t) {
  clearTimeout(toastTimer);
  $("#toast").textContent = t;
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 3600);
}
function popup(title, body, cls = "") {
  modal.className = cls;
  modal.innerHTML = `<div class="row between"><h2 id="title">${title}</h2>${btn("close", "", X, "plain square", 'aria-label="Cerrar"')}</div>${body}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function header() {
  $("header").innerHTML = `<nav class="row between">
 <button class="brand plain" data-cmd="home"><img src="/mark.svg" alt="">Última Tirada</button>
 <div class="row navlinks">
 ${btn("ranking", "<span>Ranking</span>", Trophy, "plain", 'aria-label="Ranking"')}
 ${btn("rules", "<span>Reglas</span>", BookOpen, "plain rules", 'aria-label="Reglas"')}
 ${btn("account", "<span>" + (name || "Iniciar sesión") + "</span>", UserRound, "account", 'aria-label="Cuenta"')}
 </div></nav>`;
}
function home() {
  room = null;
  throwKey = "";
  roundKey = "";
  selected = [];
  history.replaceState(null, "", "/");
  modal.close();
  header();
  const last = localStorage.ut_last;
  main.className = "home";
  main.innerHTML = `
 <div class="hero">
 <section class="intro">
 <div class="eyebrow">${icon(Crosshair)} Dados de supervivencia</div>
 <h1>Última<br><em>Tirada</em></h1>
 <p>Tira los dados. Equípate. Sobrevive.</p>
 <div class="actions">${btn("create", "Crear sala", Plus, "primary big")}${btn("join", "Unirme", LogIn, "big")}</div>
 <div class="row links">${btn("practice", "Practicar con bots", Bot, "plain")}${last && name ? btn("resume", "Volver a sala", RotateCcw, "plain") : ""}</div>
 </section>
 <div class="art" aria-hidden="true">
 <div class="grid"></div>
 <svg viewBox="0 0 700 700" fill="none" class="orbits">
 <g transform="rotate(-29 350 350)">
 <ellipse cx="350" cy="350" rx="372" ry="191" stroke="#bafa39" stroke-opacity=".45"/>
 <ellipse cx="350" cy="350" rx="388" ry="207" stroke="#bafa39" stroke-dasharray="3 10" stroke-opacity=".35"/>
 <path d="M-22 350a372 191 0 0 1 88-123M722 350a372 191 0 0 1-120 140" stroke="#c1f850" stroke-width="2"/>
 <circle cx="32" cy="449" r="6" fill="#bafa39"/><circle cx="685" cy="267" r="5" fill="#bafa39"/>
 </g>
 <g stroke="#c0fa46" stroke-width="2">
 <path d="M97 163h20m-10-10v20M572 560h18m-9-9v18M583 139h14m-7-7v14M233 586h15m-7-7v14"/>
 </g></svg>
 <img src="/dice.webp" alt="">
 </div></div>
 <footer class="row">${icon(UsersRound)}2–10 jugadores<i></i>${icon(Swords)}Individual o parejas<i></i>${icon(Heart)}Vida ajustable<div class="stripe"></div></footer>`;
}
function auth(signup = false) {
  popup(
    signup ? "Crear cuenta" : "Iniciar sesión",
    `
 <p>${pending ? "Necesitas una cuenta para jugar en línea. " : ""}Solo necesitas un nombre y una contraseña.</p>
 <form id="auth" data-op="${signup ? "register" : "login"}">
 <label>Nombre de jugador<input name="name" autocomplete="username" minlength="3" maxlength="18" required placeholder="Tu nombre"></label>
 <label>Contraseña<input name="password" type="password" autocomplete="${signup ? "new" : "current"}-password" minlength="8" maxlength="128" required placeholder="Mínimo 8 caracteres"></label>
 ${signup ? "<small>Guárdala bien. No hay recuperación por correo.</small>" : ""}
 <button class="primary">${signup ? "Crear cuenta" : "Entrar"}${icon(ArrowRight)}</button>
 ${btn(signup ? "login" : "register", signup ? "Ya tengo cuenta" : "Crear cuenta", null, "plain accent")}
 </form>`,
  );
}
function account() {
  pending = "";
  if (!name) return auth();
  popup(
    name,
    "<p>Sesión iniciada en este dispositivo.</p>" +
      btn("logout", "Cerrar sesión", null, "wide"),
  );
}
function fields(c) {
  const number = (k) => {
    const [title, min, max] = limits[k];
    return `<label>${title}<input required type="number" inputmode="numeric" name="${k}" min="${min}" max="${max}" value="${c[k]}"></label>`;
  };
  const toggle = (k, title, description) =>
    `<label class="switch"><span>${title}<small>${description}</small></span><input type="checkbox" role="switch" name="${k}" ${c[k] ? "checked" : ""}></label>`;
  return `<div class="fields"><div class="numbers">${number("hp")}${number("damage")}</div>
 ${toggle("storm", "Tormenta", "Daño creciente desde la ronda 6.")}
 ${toggle("dual", "Comprar y atacar", "Una acción de cada tipo si desbloqueas ambas y tienes saldo.")}
 <b class="timing">Tiempos en segundos</b><div class="numbers">${["roll", "pick", "action", "result"].map(number).join("")}</div>
 ${btn("reset", "Restablecer valores", RotateCcw, "plain reset")}</div>`;
}
function readSettings() {
  const c = {};
  for (const k of Object.keys(defaults)) {
    const input = $('.fields [name="' + k + '"]');
    c[k] = limits[k] ? input.valueAsNumber : input.checked;
  }
  return c;
}
function summary(c) {
  return `<div class="settings-summary"><b>${c.hp} de vida · ${c.damage} de daño</b>
 <small>${c.storm ? "Con tormenta" : "Sin tormenta"} · ${c.dual ? "Compra y ataque" : "Una acción por ronda"}</small>
 <small>Lanzar ${c.roll} s · Dados ${c.pick} s · Acción ${c.action} s · Resumen ${c.result} s</small></div>`;
}
function setup(cmd, config = defaults) {
  pending = cmd;
  const practice = cmd === "practice";
  if (!practice && !name) return auth(true);
  if (cmd === "join") {
    popup(
      "Unirme a una sala",
      `<form id="join"><label>Código de sala<input name="code" maxlength="8" required autocomplete="off" placeholder="A1B2C3D4"></label><button class="primary">Unirme ${icon(ArrowRight)}</button></form>`,
    );
    $("input[name=code]").value = invite || "";
    return;
  }
  const counts = Array.from({ length: 9 }, (_, i) => i + 2).filter(
    (n) => !chosenTeam || (n >= 4 && n % 2 === 0),
  );
  popup(
    practice ? "Practicar con bots" : "Crear sala",
    `
 <p>${practice ? "Entrena sin afectar el ranking." : "Comparte un enlace para invitar hasta 9 personas."}</p>
 <div class="modes">${btn("solo", "Individual", UserRound, chosenTeam ? "" : "chosen")}${btn("team", "Parejas", UsersRound, chosenTeam ? "chosen" : "")}</div>
 <p>${chosenTeam ? "De 2 a 5 parejas. Si uno cae, ambos quedan fuera." : "De 2 a 10 jugadores. Gana quien quede en pie."}</p>
 ${practice ? `<label>Jugadores, incluyéndote<select id="count">${counts.map((n) => "<option " + (n === 4 ? "selected" : "") + ">" + n + "</option>").join("")}</select></label>` : ""}
 <details class="setup"><summary>${icon(SlidersHorizontal)} Ajustes de partida ${icon(ChevronRight)}</summary>${fields(config)}</details>
 ${btn("confirm", practice ? "Comenzar práctica" : "Crear sala", ArrowRight, "primary wide")}`,
  );
}
function rules() {
  const c = room?.config || defaults;
  popup(
    "Cómo jugar",
    `
 <p>Sobrevive con ${c.hp} de vida. Cada ronda todos tiran a la vez. Los puntos sirven para equiparte y atacar.</p>
 <details open><summary>Tiradas y puntos</summary>
 <p>Tienes ${c.roll} s para lanzar y ${c.pick} s para elegir dados. Selecciona dados que puntúen en esa tirada. Guarda para cobrar o aparta y vuelve a tirar el resto. Si puntúan los seis, vuelves a tener seis dados.</p>
 <div class="sheet">${scoreRows.map(([a, b]) => `<div class="row between"><span>${a}</span><strong>${b}</strong></div>`).join("")}</div>
 <p>Si nada puntúa, haces farkle. Pierdes lo que arriesgaste esa ronda, pero conservas el saldo y los permisos. Si agotas el tiempo, guardas lo apartado y la mejor selección de tu tirada actual.</p></details>
 <details><summary>Permisos y combate</summary><p>Empiezas con 500 puntos. Cada ronda presenta dos combinaciones nuevas de 2, 3 o 4 dados. Consigue todos los valores de una combinación en un mismo lanzamiento para habilitar esa acción. No hace falta apartarlos.</p>
 <p>La misión de cada ronda da otra vía. Puede exigir guardar de 450 a 1000 puntos, hacer farkle o liderar en puntos guardados. Si hay empate positivo, ganan todos los líderes.</p>
 <p>Al terminar tus tiradas puedes actuar enseguida. Tienes ${c.action} s por acción. ${c.dual ? "Puedes comprar y atacar una vez cada uno, en cualquier orden, si tienes ambos permisos y saldo." : "Elige una compra o un ataque."} Si pasas o se acaba tu tiempo, se conservan tus elecciones. El premio por liderar se decide al terminar todas las tiradas y da tiempo adicional si abre otra opción. Cada ataque hace ${c.damage} de daño base y cuesta 250 más 100 por nivel de coraza rival y 50 por cada 20 de escudo o fracción. El precio se fija al elegir. Primero se aplican las compras y después todos los ataques, incluso los de quienes caigan.</p></details>
 <details><summary>Arsenal y parejas</summary><p>Si cae uno, quedan fuera los dos. Si ambos atacan al mismo rival, cada golpe hace 6 de daño extra. Cobertura protege a los dos.</p>
 ${Object.values(items)
   .map(
     ([n, c, d, max]) =>
       `<p><strong>${n} · ${c}</strong> — ${d}${max ? " (máx. " + max + " niveles)" : ""}</p>`,
   )
   .join("")}</details>
 <details><summary>Tormenta y ranking</summary><p>${c.storm ? "Desde la ronda 6 la tormenta quita 5 de vida a todos y sube 5 por ronda. Ignora el escudo." : "La tormenta está desactivada."} El resumen dura ${c.result} s como máximo. Gana la última persona o pareja viva. Si todos caen hay empate.</p><p>Solo cuentan las partidas en línea terminadas. Las victorias incluyen ambos modos. Los puntos son todos los guardados, aunque se gasten. Cada integrante de la pareja ganadora suma una victoria de equipo.</p></details>`,
    "manual",
  );
}
async function api(op, data = {}) {
  const res = await fetch("/api/room", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, guest, ...data }),
  });
  if (!res.headers.get("content-type")?.includes("json") && !res.ok)
    throw Error("No se pudo conectar.");
  const body = await res.json();
  if (body.error) throw Error(body.error);
  return body;
}
async function ranking(sort = "wins") {
  lastSort = sort;
  const { ranking } = await api("ranking", { sort });
  popup(
    "Ranking",
    `<div class="tabs row">${[
      ["wins", "Victorias"],
      ["points", "Puntos"],
      ["team_wins", "En pareja"],
    ]
      .map(([key, text]) =>
        btn(
          "sort",
          text,
          null,
          key === sort ? "chosen" : "",
          'data-sort="' + key + '"',
        ),
      )
      .join("")}</div>
 ${ranking.length ? ranking.map((r, i) => `<div class="rank row"><b>${i + 1}</b><span>${r.name}</span><strong>${fmt(r[sort])}</strong></div>`).join("") : "<p>La clasificación se estrenará con la primera partida en línea terminada.</p>"}
 <small>Hasta 100 jugadores · Solo partidas en línea.</small>`,
  );
}
function lobby() {
  const { code, team, seats, me } = room;
  const ready = team
    ? seats.length >= 4 && seats.length % 2 === 0
    : seats.length >= 2;
  main.innerHTML = `<section class="panel lobby"><div class="row between"><div class="eyebrow">${team ? "Parejas" : "Individual"} · ${seats.length}/10</div>${btn("leave", "Salir", ArrowLeft, "plain")}</div>
 <h2 class="code">${code}</h2>
 ${btn("copy", "Copiar enlace", Copy, "wide")}
 ${summary(room.config)}
 ${!me ? btn("edit", "Editar ajustes", SlidersHorizontal, "plain accent edit") : ""}
 <div class="list">${seats.map((p, i) => `<div class="row rank"><b>${team ? "P" + (1 + Math.floor(i / 2)) : i + 1}</b><span>${p.name}${i === me ? " (tú)" : ""}</span>${!i ? icon(Medal) : team && !me && i > 1 ? btn("swap", "", ChevronUp, "plain", 'aria-label="Subir" data-index="' + i + '"') : ""}</div>`).join("")}</div>
 <p>${team ? "Se necesitan de 2 a 5 parejas completas. " + (!me ? "Usa las flechas para organizar las parejas." : "") : "Mínimo dos jugadores."}</p>
 ${!me ? btn("start", "Empezar partida", Dices, "wide primary", ready ? "" : "disabled") : "<p>El anfitrión iniciará la partida.</p>"}</section>`;
}

const pips = (values) =>
  values
    .map(
      (n) => '<span class="pip">' + String.fromCodePoint(9855 + n) + "</span>",
    )
    .join("");
const label = (p, s) => {
  if (!p.hp) return "Fuera";
  if (["dice", "action"].includes(s.phase)) {
    if (p.stage === "act") return "Decide";
    if (p.stage === "ready") return "Listo";
    return p.stage === "pick" ? "Elige dados" : "Tirando";
  }
  return p.bust ? "Farkle" : "+" + p.earned;
};
function roster(s, me) {
  return `<aside class="panel"><div class="row between"><b>Jugadores</b><small>${s.players.filter((p) => p.hp).length} en pie</small></div>
 ${s.players
   .map(
     (p) => `<div class="person ${p.hp ? "" : "out"}">
 <div class="row between"><b>${s.team ? '<span class="pair">P' + (p.team + 1) + "</span> " : ""}${p.name}${p.id === me && !room.practice ? " · Tú" : ""}</b><small>${label(p, s)}</small></div>
 <div class="row life"><span style="--hp:${(100 * p.hp) / room.config.hp}%"></span>${p.hp}${p.shield ? icon(Shield) + p.shield : ""}</div></div>`,
   )
   .join("")}
 ${btn("history", "Historial", ScrollText, "plain wide")}</aside>`;
}
function choices(s, p) {
  return p.orders
    .map((o) =>
      o.id === "attack"
        ? "Ataque a " + s.players[o.target].name
        : items[o.id][0],
    )
    .join(" · ");
}
function decision(s, p) {
  const partner = s.team
    ? s.players.find((t) => t.team === p.team && t.id !== p.id)
    : null;
  const canShop = Object.keys(items).some((k) => allowed(s, p, k));
  const canHit = s.players.some((t) => allowed(s, p, "attack", t.id));
  if (!tab || !canShop || !canHit) tab = canHit ? "attack" : "shop";
  const attacker = p.orders.some((o) => o.id === "sword")
    ? { ...p, sword: p.sword + 1 }
    : p;
  const list =
    tab === "attack"
      ? s.players
          .filter((t) => t.hp && p.team !== t.team)
          .map((t) =>
            btn(
              "attack",
              `<span>${t.name}<small>${t.hp} vida · ${t.shield} escudo · ${damage(attacker, t, s.config)} daño</small></span><b>${price(t)} pts</b>`,
              Crosshair,
              "option",
              'data-target="' +
                t.id +
                '" ' +
                (allowed(s, p, "attack", t.id) ? "" : "disabled"),
            ),
          )
          .join("")
      : Object.entries(items)
          .filter(([k]) => k !== "cover" || s.team)
          .map(([k, [item, cost, desc, max]]) =>
            btn(
              k,
              `<span>${item}${max ? " · " + p[k] + "/" + max : ""}<small>${desc}</small></span><b>${cost} pts</b>`,
              [Swords, Zap, Shield, Shield, Heart, Handshake][
                Object.keys(items).indexOf(k)
              ],
              "option",
              allowed(s, p, k) ? "" : "disabled",
            ),
          )
          .join("");
  return `<div class="row between"><h3>${p.orders.length ? "Segunda acción" : s.config.dual && canShop && canHit ? "Primera acción" : "Elige una acción"}</h3>${btn("pass", p.orders.length ? "Terminar" : "Pasar", ChevronRight, "plain")}</div>
 <div class="modes">${btn("attacks", "Atacar", Swords, tab === "attack" ? "chosen" : "", canHit ? "" : "disabled")}${btn("shop", "Comprar", ShoppingBag, tab === "shop" ? "chosen" : "", canShop ? "" : "disabled")}</div>
 ${partner ? '<small class="tactic">' + partner.name + " · " + partner.hp + " de vida · " + partner.shield + " de escudo" + (partner.aim ? " · Apunta a " + partner.aim + " (+6 por golpe si coinciden)" : " · Ataque conjunto +6 por golpe") + "</small>" : ""}
 <div class="options">${list}</div>`;
}
function board(s, p) {
  const result = p.bust ? "¡Farkle!" : p.earned + " pts guardados";
  if (s.phase === "end" || s.phase === "result") {
    const end = s.phase === "end";
    return `<section class="outcome"><div class="eyebrow">${end ? icon(Trophy) + " Fin de partida" : result}</div>
  <h2>${end ? (s.winners.length ? s.winners.join(" y ") + " " + (s.team ? "ganan" : "gana") : "Empate") : "Ronda " + s.round}</h2>
  ${s.reports?.map((t) => "<p>" + t + "</p>").join("") || "<p>Todos conservaron su saldo.</p>"}
  ${end ? btn("rematch", room.practice ? "Revancha" : "Revancha · " + (s.again || []).length + "/" + s.players.length, RotateCcw, "primary wide", s.again?.includes(p.id) ? "disabled" : "") + btn("exit", "Inicio", House, "wide") : p.hp ? btn("next", p.next ? "Esperando…" : "Siguiente ronda", ArrowRight, "primary wide", p.next ? "disabled" : "") : ""}</section>`;
  }
  if (!p.hp)
    return "<h2>Fuera de combate</h2><p>Puedes seguir viendo la partida.</p>";
  if (p.stage === "act") {
    return (
      `<small>${result}</small>${p.orders.length ? `<div class="receipt">${icon(Check)}${choices(s, p)}</div>` : ""}` +
      decision(s, p)
    );
  }
  if (p.stage === "ready") {
    const pending = s.players.filter((t) => t.hp && t.stage !== "ready").length;
    const leading =
      s.phase === "dice" &&
      s.event.kind === "top" &&
      p.earned > 0 &&
      (!p.orders.length || (s.config.dual && p.orders.length === 1));
    const info = p.orders.length
      ? choices(s, p)
      : p.attack || p.shop
        ? "Sin acciones pendientes"
        : "Sin acciones habilitadas";
    return `<section class="outcome"><div class="eyebrow">${icon(Check)} Turno listo</div><h2>${result}</h2>
    <strong>${info}</strong>
    <p>${leading ? "El premio por liderar se decide al terminar las tiradas. " : ""}${pending === 1 ? "Falta 1 jugador." : "Faltan " + pending + " jugadores."} La ronda avanza automáticamente.</p></section>`;
  }
  const pick = p.stage === "pick";
  const value = score(selected.map((i) => p.dice[i]));
  const stop = bank(p, p.pot + value);
  return `<div class="row between pot"><b>${pick ? "Elige los dados" : "Tu tirada"}</b><span>${p.pot} pts en riesgo</span></div>
 <div class="tray" id="tray"></div>
 <div class="hint">${pick ? (value ? "Selección · +" + value + " pts" : selected.length ? "Esa selección no puntúa" : "Toca los dados que puntúan") : p.kept.length ? "Apartados " + pips(p.kept) : p.rolls ? "¡Dados calientes! Vuelven los seis." : "Cada 1 vale 100 y cada 5 vale 50"}</div>
 ${pick ? `<div class="modes">${btn("keep", "Apartar", Plus, "", value ? "" : "disabled")}${btn("bank", "Guardar " + stop, Check, "primary", value ? "" : "disabled")}</div>${btn("best", "Seleccionar lo mejor", Zap, "plain wide")}` : btn("roll", "Tirar " + p.count + (p.count === 1 ? " dado" : " dados"), Dices, "primary wide big")}`;
}
function game() {
  const s = room.state,
    p = s.players[room.me];
  const key = [room.code, s.round, p.rolls].join(".");
  const fresh = key !== throwKey;
  if (roundKey !== room.code + "." + s.round) {
    roundKey = room.code + "." + s.round;
    tab = "";
    selected = [];
  }
  if (fresh) {
    selected = [];
    throwKey = key;
  }
  const rolling = fresh && p.rolls && p.bust;
  if (fresh && p.rolls && p.dice.length)
    animatingUntil = performance.now() + 1250;
  const slots = p.dice.length ? p.dice : [1, 5, 3, 4, 2, 6].slice(0, p.count);
  const cash = ["dice", "action"].includes(s.phase) ? balance(s, p) : p.money;
  const combo = (id, title, ico) =>
    `<div class="row combo ${p[id] ? "active" : ""}"><b>${icon(ico)}${title}${icon(p[id] ? Check : Lock)}</b><span>${pips(s[id])}</span></div>`;
  main.innerHTML = `<section class="arena">
 <div class="row between topbar">${btn("home", "", House, "plain", 'aria-label="Salir"')}<div class="eyebrow">${room.practice ? "Práctica · " : ""}Ronda ${s.round}</div><div class="row clock">${icon(Clock3)}<b id="time"></b></div></div>
 <div class="row status"><b>${p.name}</b><span>${icon(Heart)} ${p.hp}</span><span>${icon(Shield)} ${p.shield}</span><span class="cash">${icon(Coins)} ${fmt(cash)} pts</span></div>
 <div class="mission">${icon(Target)}${eventText(s.event, s.config)}${storm(s.round, s.config) ? '<span class="fire">' + icon(Flame) + " −" + storm(s.round, s.config) + "</span>" : ""}</div>
 <div class="row combos">${combo("attack", "Atacar", Swords)}${combo("shop", "Comprar", ShoppingBag)}</div>
 <div class="panel play">${rolling ? '<h3>¡Farkle!</h3><div class="tray" id="tray"></div>' : board(s, p)}</div>
 ${p.hp && s.phase !== "end" ? `<div class="inventory">Filo ${p.sword} · Fortuna ${p.luck} · Coraza ${p.armor}</div>` : ""}
 </section>${roster(s, room.me)}`;
  clock();
  showDice(
    $("#tray"),
    slots,
    selected,
    !!(fresh && p.rolls && p.dice.length),
    p.stage !== "pick",
  );
  if (rolling)
    setTimeout(() => {
      if (room?.state && key === throwKey) game();
    }, 1350);
}
function clock() {
  if (!room?.state || !$("#time")) return;
  const s = room.state;
  const until =
    s.phase === "result"
      ? s.until
      : s.phase === "end"
        ? 0
        : s.players[room.me].until;
  const left = Math.max(0, Math.ceil((until - Date.now() - offset) / 1000));
  $("#time").textContent = until ? (left ? left + " s" : "…") : "—";
  if (until && !left && !document.hidden) poll();
  $("#time").classList.toggle("urgent", left <= 5 && !!until);
}
function render(v) {
  offset = v.now - Date.now();
  if (v.same) return;
  room = v;
  if (!v.practice) localStorage.ut_last = v.code;
  main.className = v.state ? "match" : "waiting";
  if (v.state) game();
  else lobby();
}
async function openRoom(op, data) {
  const v = await api(op, data);
  modal.close();
  pending = "";
  history.replaceState(null, "", v.practice ? "/" : "/?s=" + v.code);
  render(v);
}
async function poll() {
  if (!room || busy || polling || performance.now() < animatingUntil) return;
  const old = room;
  polling = true;
  try {
    const v = await api("poll", { code: old.code, version: old.version });
    if (old === room && !busy) render(v);
  } catch (e) {
    if (/sesión|cuenta/.test(e.message)) {
      name = "";
      home();
    }
    if (!document.hidden) toast(e.message);
  } finally {
    polling = false;
  }
}
setInterval(clock, 200);
setInterval(() => {
  if (!document.hidden) poll();
}, 1250);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) poll();
});
async function action(cmd, el) {
  const s = room?.state,
    p = s?.players[room.me];
  switch (cmd) {
    case "close":
      modal.close();
      break;
    case "home":
      if (!room) return;
      if (s?.phase === "end") return home();
      return popup(
        "¿Salir de la sala?",
        `<p>${room.practice ? "Terminarás la práctica." : s ? "Los turnos seguirán corriendo. Podrás volver con el código " + room.code + "." : "Se liberará tu lugar."}</p>` +
          btn(s ? "exit" : "leave", "Salir", ArrowLeft, "wide") +
          btn("close", "Seguir jugando", null, "wide primary"),
      );
    case "exit":
      return home();
    case "leave":
      await api("leave", { code: room.code });
      delete localStorage.ut_last;
      return home();
    case "account":
      return account();
    case "login":
      return auth();
    case "register":
      return auth(true);
    case "logout":
      await api("logout");
      name = "";
      delete localStorage.ut_last;
      return home();
    case "ranking":
      return ranking(lastSort);
    case "sort":
      return ranking(el.dataset.sort);
    case "rules":
      return rules();
    case "history":
      return popup("Historial", s.log.map((t) => "<p>" + t + "</p>").join(""));
    case "create":
    case "join":
    case "practice":
      chosenTeam = false;
      return setup(cmd);
    case "team":
    case "solo":
      chosenTeam = cmd === "team";
      return setup(pending, readSettings());
    case "reset":
      $(".fields").outerHTML = fields(defaults);
      break;
    case "edit":
      return popup(
        "Ajustes de sala",
        fields(room.config) +
          btn("save", "Guardar ajustes", Check, "primary wide"),
      );
    case "save":
    case "confirm": {
      const bad = $(".fields input:invalid");
      if (bad) {
        if ($("details.setup")) $("details.setup").open = true;
        bad.reportValidity();
        return;
      }
      const config = readSettings();
      if (cmd === "save")
        return openRoom("configure", { code: room.code, config });
      return openRoom("create", {
        config,
        team: chosenTeam,
        practice: pending === "practice",
        count: Number($("#count")?.value),
      });
    }
    case "resume":
      return openRoom("join", { code: localStorage.ut_last });
    case "copy":
      try {
        await navigator.clipboard.writeText(
          location.origin + "/?s=" + room.code,
        );
        toast("Enlace copiado");
      } catch {
        popup(
          "Enlace de invitación",
          '<input readonly value="' +
            location.origin +
            "/?s=" +
            room.code +
            '">',
        );
        $("dialog input").select();
      }
      break;
    case "start":
    case "rematch":
    case "swap":
      if (cmd === "rematch") {
        throwKey = "";
        roundKey = "";
      }
      return render(
        await api(cmd, { code: room.code, index: Number(el.dataset.index) }),
      );
    case "shop":
    case "attacks":
      tab = cmd === "shop" ? "shop" : "attack";
      return game();
    case "die": {
      const i = Number(el.dataset.index);
      selected = selected.includes(i)
        ? selected.filter((n) => n !== i)
        : [...selected, i];
      return game();
    }
    case "best":
      selected = best(p.dice).indices;
      return game();
    default:
      if (!s) return;
      render(
        await api("move", {
          code: room.code,
          round: s.round,
          phase: s.phase,
          rolls: p.rolls,
          stage: p.stage,
          picks: selected,
          action: cmd,
          target: Number(el.dataset.target),
        }),
      );
  }
}
async function run(fn) {
  if (busy) return;
  busy = true;
  const wait = setTimeout(() => document.body.classList.add("busy"), 200);
  try {
    await fn();
  } catch (e) {
    if (modal.open) {
      modal.querySelector(".error")?.remove();
      const err = document.createElement("p");
      err.className = "error";
      err.textContent = e.message;
      modal.append(err);
    } else toast(e.message);
  } finally {
    clearTimeout(wait);
    document.body.classList.remove("busy");
    busy = false;
  }
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-cmd]");
  if (el) {
    if (busy && booting && !invite) firstCommand = el.dataset.cmd;
    else run(() => action(el.dataset.cmd, el));
  }
  if (e.target === modal && e.clientX < modal.getBoundingClientRect().left)
    modal.close();
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target,
    values = Object.fromEntries(new FormData(f));
  run(async () => {
    if (f.id === "join")
      return openRoom("join", { code: values.code.trim().toUpperCase() });
    const data = await api(f.dataset.op, values);
    name = data.name;
    header();
    modal.close();
    if (pending) setup(pending);
    else if (!room) home();
  });
});
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (room?.state) game();
  }, 180);
});
let booting = true,
  firstCommand = "";
home();
run(async () => {
  const session = await api("session");
  name = session.name || "";
  home();
  if (invite) {
    if (name) await openRoom("join", { code: invite });
    else setup("join");
  }
}).then(() => {
  booting = false;
  if (firstCommand && !room) run(() => action(firstCommand));
});
