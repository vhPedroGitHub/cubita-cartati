const $ = (id) => document.getElementById(id);
const { characters, rules, esc } = game(
  { getElementById: () => ({ addEventListener() {} }), addEventListener() {} },
  {},
  {},
);
const app = $("app"),
  modal = $("modal");
const invite = new URLSearchParams(location.search).get("sala") || "";
let code = "",
  version = 0,
  tab = "hand",
  pending,
  busy = false,
  timer,
  toastTimer;
const token = (localStorage.playerKey ||= Array.from(
  crypto.getRandomValues(new Uint8Array(32)),
  (v) => v.toString(16).padStart(2, "0"),
).join(""));
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 3500);
}
function home() {
  app.className = "home";
  app.innerHTML = `<header class="brand"><span class="flag"></span>CUBA EN JUEGO<a href="/local.html">Jugar en un dispositivo</a></header>
 <div class="intro"><div class="poster"><h1>RESUELVE<span class="gold">.</span></h1><p>El que no inventa, no resuelve.</p><img src="/habana.svg" alt="Un almendrón rojo frente al Capitolio de La Habana"></div>
 <form class="stack form"><div class="switch"><button type="button" id="create">Crear sala</button><button type="button" id="join">Unirme</button></div>
 <div><label for="name">Tu nombre</label><input id="name" required maxlength="24" autocomplete="nickname" value="${esc(localStorage.nickname)}" placeholder="¿Cómo te llaman?"></div>
 <div><label for="char">Personaje</label><select id="char">${characters.map((c) => `<option value="${c.id}">${c.e}  ${c.n}</option>`).join("")}</select><small id="hint"></small></div>
 <div class="goal" id="options"><div><label for="mode">Modalidad</label><select id="mode"><option value="ffa">Todos contra todos</option><option value="team">2 vs. 2</option></select></div><div><label for="goal">Meta ⭐</label><input type="number" min="3" max="99" id="goal" value="10" required></div></div>
 <div id="entry"><label for="code">Código de sala</label><input id="code" value="${esc(invite)}" maxlength="8" placeholder="8 caracteres" autocapitalize="characters" required></div>
 <button class="primary" id="go"></button>${/^[A-F0-9]{8}$/.test(localStorage.room) ? `<button type="button" id="resume">Volver a la sala ${localStorage.room}</button>` : ""}</form></div>
 <details><summary>Cómo se juega</summary>${rules}</details><small>Las salas caducan tras 7 días sin jugar. Para volver, usa el mismo navegador.</small>`;
  let joining;
  function toggle(join) {
    joining = join;
    $("entry").hidden = $("code").disabled = !join;
    $("options").hidden = $("goal").disabled = join;
    $("create").className = join ? "" : "on";
    $("join").className = join ? "on" : "";
    $("go").textContent = join ? "Entrar a la sala →" : "Crear sala privada →";
  }
  $("join").onclick = () => toggle(true);
  $("create").onclick = () => toggle(false);
  toggle(!!invite);
  $("mode").onchange = () =>
    ($("goal").value = $("mode").value === "team" ? 16 : 10);
  $("char").onchange = () =>
    ($("hint").textContent = characters[$("char").selectedIndex].d);
  $("char").onchange();
  if ($("resume"))
    $("resume").onclick = () => send("resume", { code: localStorage.room });
  document.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    send(joining ? "join" : "create", {
      code: $("code").value.trim().toUpperCase(),
      name: $("name").value,
      char: $("char").value,
      goal: Number($("goal").value),
      mode: $("mode").value,
    });
  };
}
async function send(op, params = {}) {
  if (busy) return;
  busy = true;
  clearTimeout(timer);
  if ($("go")) $("go").disabled = true;
  try {
    const response = await fetch("/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, version, token, tab, op, ...params }),
      signal: AbortSignal.timeout(14000),
    });
    const r = await response.json();
    if (r.error) {
      toast(r.error);
      return;
    }
    if ($("signal")) $("signal").textContent = "● En línea";
    if (r.same) return;
    if (!code) window.scrollTo(0, 0);
    localStorage.room = code = r.code;
    localStorage.nickname = r.name;
    history.replaceState(null, "", "/?sala=" + code);
    version = r.version;
    tab = r.tab;
    app.className = "app";
    app.innerHTML =
      `<div class="row between bar"><span><b class="gold">${code}</b> · ${esc(r.name)}</span><small id="signal">● En línea</small><a href="/">Salir</a></div>` +
      r.body;
    modal.innerHTML = r.modal;
    pending = r.modal ? params.action : null;
    if (r.message) toast(r.message);
    if ($("start")) $("start").onclick = () => send("start");
    if ($("copy"))
      $("copy").onclick = async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          toast("Enlace copiado");
        } catch {
          prompt("Comparte este enlace", location.href);
        }
      };
    if (r.end) code = "";
  } catch {
    if ($("signal")) $("signal").textContent = "Reconectando…";
    else toast("Error de conexión. Vuelve a intentarlo.");
  } finally {
    busy = false;
    if ($("go")) $("go").disabled = false;
    if (code)
      timer = setTimeout(() => send("poll"), document.hidden ? 15000 : 3000);
  }
}
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-act]");
  if (!button || busy) return;
  const d = button.dataset;
  if (d.act === "quit") return location.assign("/");
  if (d.act === "close") {
    modal.innerHTML = "";
    pending = null;
    return;
  }
  if (d.act === "tab") return send("view", { tab: d.value });
  const values = Object.fromEntries(
    [...document.querySelectorAll("input,select")].map((el) => [
      el.id,
      el.value,
    ]),
  );
  send("move", {
    action: {
      ...(d.act === "confirm" ? pending : d),
      confirm: d.act === "confirm",
      values,
    },
  });
});
document.addEventListener("visibilitychange", () => {
  if (code && !document.hidden) send("poll");
});
home();
if (invite && invite === localStorage.room) send("resume", { code: invite });
