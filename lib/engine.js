// Adaptador por petición para compartir el motor con la partida local.
const game = require("../public/game");
function engine() {
  const nodes = Object.create(null),
    notice = {};
  let click;
  const get = (id) => (nodes[id] ??= { innerHTML: "", addEventListener() {} });
  const core = game(
    {
      getElementById: get,
      addEventListener(type, fn) {
        if (type === "click") click = fn;
      },
    },
    { scrollTo() {} },
    notice,
  );
  const html = () => get("app").innerHTML;
  const modal = () => get("modal").innerHTML;
  function fields(source, values) {
    for (const [, id, list] of source.matchAll(
      /<select id="(\w+)">([\s\S]*?)<\/select>/g,
    )) {
      const allowed = Array.from(
        list.matchAll(/<option value="([^"]*)"/g),
        (m) => m[1],
      );
      if (!allowed.includes(values[id])) throw Error("invalid");
      get(id).value = values[id];
    }
    for (const [, id] of source.matchAll(/<input id="(\w+)"/g)) {
      if (!/^\d{1,2}$/.test(values[id])) throw Error("invalid");
      get(id).value = String(values[id]);
    }
  }
  function act(input) {
    const { act, i, id, values = {} } = input;
    // Solo se admiten controles habilitados en la vista de este jugador.
    const button = Array.from(
      html().matchAll(/<button [^>]*>/g),
      (m) => m[0],
    ).find((tag) => {
      const data = Object.fromEntries(
        Array.from(tag.matchAll(/data-(\w+)="([^"]*)"/g), (m) => [m[1], m[2]]),
      );
      return (
        data.act === act &&
        data.i === i &&
        data.id === id &&
        !tag.includes("disabled")
      );
    });
    if (!button || ["lock", "audio", "tab", "quit", "openGate"].includes(act))
      throw Error("invalid");
    const fire = (dataset) =>
      click({ target: { closest: () => ({ dataset }) } });
    if (act === "acceptTrade") fields(html(), values);
    fire({ act, i, id });
    if (input.confirm) {
      if (!modal().includes('data-act="confirm"')) throw Error("invalid");
      fields(modal(), values);
      fire({ act: "confirm" });
    }
  }
  return { core, html, modal, notice, act };
}
module.exports = engine;
