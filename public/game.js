function game(document, window, server) {
  "use strict";
  const R = ["Dinero", "Comida", "Energía", "Internet", "Contactos"],
    E = ["💵", "🍗", "⚡", "📶", "🤝"];
  const Z = () => [0, 0, 0, 0, 0],
    vec = (i, n) => Z().map((_, j) => (j === i ? n : 0)),
    esc = (v) =>
      String(v ?? "").replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      );
  const sh = (a) => {
      a = [...a];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    sum = (a) => a.reduce((s, n) => s + n, 0),
    fmt = (a) =>
      a
        .map((n, i) => (n ? `${E[i]}${n}` : ""))
        .filter(Boolean)
        .join(" · ") || "Gratis",
    signed = (a) =>
      a
        .map((n, i) => (n ? `${n > 0 ? "+" : ""}${n} ${E[i]}` : ""))
        .filter(Boolean)
        .join(" · "),
    cost = (...a) => a;
  const C = {};
  function card(id, n, e, t, d, x = {}, q = "") {
    C[id] = { id, n, e, t, d, q, ...x };
  }
  function res(id, n, e, v, q) {
    card(id, n, e, "resourceC", "Recibe " + fmt(v) + ".", { v }, q);
  }
  res(
    "remesa",
    "El tío de Miami",
    "💸",
    [5, 0, 0, 0, 0],
    "Mijo, revisa la cuenta.",
  );
  res("pollo", "Sacaron pollo", "🍗", [0, 4, 0, 0, 0], "¡Marca ahí!");
  res(
    "luz",
    "¡Pusieron la corriente!",
    "💡",
    [0, 0, 4, 0, 0],
    "Corre, pon a cargar todo.",
  );
  res(
    "recarga",
    "Recarga internacional",
    "📱",
    [0, 0, 0, 4, 0],
    "Aprovecha la promo.",
  );
  res(
    "socio",
    "Tengo un socio",
    "🤝",
    [0, 0, 0, 0, 4],
    "Eso yo te lo resuelvo.",
  );
  res("venta", "Vendí una pacotilla", "📦", [3, 0, 0, 0, 1], "Todo original.");
  res(
    "croqueta",
    "Croquetas del barrio",
    "🍘",
    [0, 3, 0, 0, 1],
    "¿De qué son? De croqueta.",
  );
  res(
    "bateria",
    "Batería prestada",
    "🔋",
    [0, 0, 3, 0, 1],
    "Devuélvemela cargada.",
  );
  res(
    "wifi",
    "El wifi del vecino",
    "📡",
    [0, 0, 0, 3, 1],
    "La clave es un secreto.",
  );
  res("mandado", "Un mandadito", "🛍️", [2, 2, 0, 0, 0], "Ya que vas por ahí.");
  res("pomo", "Pomo congelado", "🧊", [0, 2, 2, 0, 0], "Eso aguanta.");
  res(
    "datos",
    "Vendí un paquete",
    "💾",
    [2, 0, 0, 2, 0],
    "Tengo la última temporada.",
  );
  res("vaca", "Hicimos una vaca", "🐄", [2, 0, 0, 0, 2], "Pon lo tuyo.");
  res("trueque", "Cambalache", "🔁", [1, 1, 1, 1, 1], "No se bota nada.");
  res("pan", "Pan con algo", "🥖", [0, 3, 0, 0, 0], "El algo es sorpresa.");
  res(
    "cargador",
    "Cargador de 20 metros",
    "🔌",
    [0, 0, 2, 2, 0],
    "Llega hasta el vecino.",
  );
  function atk(id, n, e, k, v, d, q) {
    card(id, n, e, "attack", d, { k, v }, q);
  }
  atk(
    "bloque",
    "Te tocó el bloque",
    "🕯️",
    "loss",
    vec(2, 3),
    "Un rival pierde hasta 3 de energía.",
    "¿No era mañana?",
  );
  atk(
    "dolar",
    "El dólar se disparó",
    "📈",
    "loss",
    vec(0, 3),
    "Un rival pierde hasta 3 de dinero.",
    "Actualiza el precio.",
  );
  atk(
    "guagua",
    "La guagua se rompió",
    "🚌",
    "slow",
    1,
    "Un rival pierde una acción de su próximo turno.",
    "Hay que bajarse.",
  );
  atk(
    "chisme",
    "Tremendo chivatazo",
    "🗣️",
    "discard",
    1,
    "Un rival descarta una carta al azar.",
    "A mí no me metas.",
  );
  atk(
    "roboPollo",
    "Se acabó el pollo",
    "🐔",
    "steal",
    vec(1, 2),
    "Roba hasta 2 de comida a un rival.",
    "El último fui yo.",
  );
  atk(
    "inspector",
    "Llegó el inspector",
    "📋",
    "suspend",
    1,
    "Suspende un negocio rival al azar durante un cobro.",
    "Los papeles, por favor.",
  );
  atk(
    "senal",
    "No hay cobertura",
    "📵",
    "offline",
    1,
    "Un rival no podrá jugar cartas con coste de internet en su próximo turno.",
    "Modo avión y quítalo.",
  );
  atk(
    "nevera",
    "Se descongeló todo",
    "🧊",
    "loss",
    vec(1, 3),
    "Un rival pierde hasta 3 de comida.",
    "Cocina eso ya.",
  );
  atk(
    "embarcado",
    "Te embarcaste",
    "🤡",
    "slow",
    1,
    "Un rival pierde una acción de su próximo turno.",
    "Eso estaba cantado.",
  );
  atk(
    "cola",
    "El último de la cola",
    "🧍",
    "missionBlock",
    1,
    "Un rival no puede completar misiones públicas durante su próximo turno.",
    "¿Quién es el último?",
  );
  atk(
    "salidero",
    "Se rompió la tubería",
    "🚰",
    "loss",
    [0, 1, 2, 0, 0],
    "Un rival pierde hasta 1 comida y 2 energía.",
    "Busca los cubos.",
  );
  atk(
    "estafa",
    "Negocio fantasma",
    "👻",
    "steal",
    vec(0, 2),
    "Roba hasta 2 de dinero.",
    "Te escribo mañana.",
  );
  atk(
    "corte",
    "Fibra cortada",
    "✂️",
    "loss",
    vec(3, 3),
    "Un rival pierde hasta 3 de internet.",
    "Es una avería.",
  );
  atk(
    "planton",
    "Me dejaron plantado",
    "🫠",
    "loss",
    vec(4, 3),
    "Un rival pierde hasta 3 contactos.",
    "Ya voy llegando.",
  );
  atk(
    "bulto",
    "Se perdió el bulto",
    "🧳",
    "discard",
    2,
    "Un rival descarta hasta dos cartas al azar.",
    "¿Dónde lo pusiste?",
  );
  atk(
    "cobrador",
    "El cobrador",
    "🧾",
    "loss",
    vec(0, 2),
    "Un rival pierde hasta 2 dinero.",
    "Vengo por lo mío.",
  );
  function def(id, n, e, match, d, reflect = false) {
    card(id, n, e, "defense", d, { match, reflect });
  }
  def(
    "ecoflow",
    "Tengo EcoFlow",
    "🔋",
    ["energy"],
    "Cancela pérdidas o robos de energía.",
  );
  def(
    "conocido",
    "Tengo un conocido",
    "🤝",
    ["suspend", "missionBlock"],
    "Cancela una inspección o bloqueo de misión.",
  );
  def(
    "nosabe",
    "Yo no sé nada",
    "🙈",
    ["discard"],
    "Cancela un descarte forzado.",
  );
  def(
    "culata",
    "Tiro por la culata",
    "🪃",
    ["*"],
    "Devuelve el sabotaje a quien lo lanzó.",
    true,
  );
  def(
    "resuelve",
    "El cubano resuelve",
    "🇨🇺",
    ["*"],
    "Cancela cualquier sabotaje directo.",
  );
  def("secreto", "Eso se queda aquí", "🤫", ["steal"], "Cancela un robo.");
  def(
    "planb",
    "Tengo plan B",
    "🧰",
    ["slow", "offline"],
    "Cancela un bloqueo de acciones o internet.",
  );
  def(
    "frio",
    "El hielo del vecino",
    "🧊",
    ["food"],
    "Cancela pérdidas o robos de comida.",
  );
  def(
    "guardado",
    "Debajo del colchón",
    "🛏️",
    ["money"],
    "Cancela pérdidas o robos de dinero.",
  );
  def(
    "contactos",
    "La agenda de mamá",
    "📒",
    ["contacts", "internet"],
    "Cancela pérdidas de contactos o internet.",
  );
  function biz(id, n, e, c, v, q, extra = {}) {
    card(
      id,
      n,
      e,
      "business",
      "Ingresos por turno: " +
        fmt(v) +
        (extra.upkeep ? " (consume 1 📶)." : "."),
      { cost: c, v, ...extra },
      q,
    );
  }
  biz(
    "pizza",
    "Pizzería de la esquina",
    "🍕",
    [3, 2, 0, 0, 0],
    [1, 1, 0, 0, 0],
    "Con queso... supuestamente.",
  );
  biz(
    "motor",
    "Motorina de alquiler",
    "🛵",
    [4, 0, 1, 0, 0],
    [2, 0, 0, 0, 0],
    "Casco incluido.",
    { transport: true },
  );
  biz(
    "solar",
    "Paneles solares",
    "☀️",
    [5, 0, 0, 0, 2],
    [0, 0, 2, 0, 0],
    "El sol no falla tanto.",
  );
  biz(
    "paquete",
    "El paquete semanal",
    "💽",
    [2, 0, 0, 2, 0],
    [1, 0, 0, 1, 0],
    "Trae novelas.",
  );
  biz(
    "puerco",
    "Criadero de puercos",
    "🐖",
    [3, 2, 0, 0, 0],
    [0, 2, 0, 0, 0],
    "Eso crece.",
  );
  biz(
    "taller",
    "Taller de inventos",
    "🛠️",
    [2, 0, 0, 0, 3],
    [0, 0, 1, 0, 1],
    "Trae la pieza.",
  );
  biz(
    "freelance",
    "Programador freelance",
    "💻",
    [2, 0, 0, 3, 0],
    [3, 0, 0, 0, 0],
    "Se cayó la reunión.",
    { upkeep: true },
  );
  biz(
    "mipyme",
    "La MIPYME",
    "🏪",
    [6, 0, 0, 0, 2],
    [3, 0, 0, 0, 0],
    "Precio en divisa.",
  );
  biz(
    "bicitaxi",
    "Bicitaxi",
    "🚲",
    [2, 0, 0, 0, 2],
    [1, 0, 0, 0, 1],
    "¿Hasta dónde?",
    { transport: true },
  );
  biz(
    "huerto",
    "Huerto del patio",
    "🌱",
    [1, 2, 0, 0, 1],
    [0, 2, 0, 0, 0],
    "De la mata a la mesa.",
  );
  biz(
    "reparacion",
    "Reparación de celulares",
    "🔧",
    [3, 0, 1, 1, 0],
    [2, 0, 0, 0, 0],
    "Eso es la placa.",
  );
  biz(
    "pelu",
    "Peluquería de portal",
    "💈",
    [2, 0, 1, 0, 1],
    [1, 0, 0, 0, 1],
    "¿El corte de siempre?",
  );
  biz(
    "helado",
    "Helado casero",
    "🍦",
    [2, 2, 1, 0, 0],
    [1, 1, 0, 0, 0],
    "No abras el congelador.",
  );
  biz(
    "red",
    "Red del barrio",
    "🖧",
    [2, 0, 1, 2, 0],
    [0, 0, 0, 2, 0],
    "Reinicia el router.",
  );
  biz(
    "cafe",
    "Café de la esquina",
    "☕",
    [2, 2, 0, 0, 0],
    [1, 0, 0, 0, 1],
    "Cortadito.",
  );
  biz(
    "almendron",
    "El almendrón",
    "🚕",
    [5, 0, 1, 0, 1],
    [3, 0, 0, 0, 0],
    "Hasta el Capitolio.",
    { transport: true },
  );
  function sp(id, n, e, k, v, d, q = "", t = "special", extra = {}) {
    card(id, n, e, t, d, { k, v, ...extra }, q);
  }
  sp(
    "favorcito",
    "Un favorcito",
    "🙏",
    "choose",
    3,
    "Elige un recurso y recibe 3.",
    "Tú sabes que yo te quiero.",
  );
  sp(
    "motorista",
    "El de la motorina",
    "🏍️",
    "actions",
    2,
    "Gana 2 acciones.",
    "Súbete.",
  );
  sp(
    "inventoc",
    "Invento cubano",
    "🛠️",
    "discount",
    3,
    "Reduce en hasta 3 recursos tu próxima misión pública este turno.",
    "No preguntes cómo.",
  );
  sp(
    "bemba",
    "Radio Bemba",
    "📻",
    "scout",
    1,
    "Descubre una carta aleatoria de un rival, en privado.",
    "No lo repitas.",
  );
  sp(
    "cambio",
    "Cambia el plan",
    "🔄",
    "convert",
    3,
    "Convierte hasta 3 unidades de un recurso en otro.",
    "Algo sale.",
  );
  sp(
    "doble",
    "Doble turno de trabajo",
    "🧑‍🔧",
    "income",
    1,
    "Cobra de nuevo tus negocios activos.",
    "Hay que luchar.",
  );
  sp(
    "feria",
    "Feria de oportunidades",
    "🎪",
    "draw",
    3,
    "Roba 3 cartas.",
    "Mira todo lo que hay.",
  );
  sp(
    "chanchullo",
    "El intermediario",
    "🤝",
    "tradeBoost",
    2,
    "Recibe 2 dinero al cerrar tu próximo trato este turno.",
    "Yo pongo el contacto.",
  );
  sp(
    "suerte",
    "A ver si cuela",
    "🎲",
    "dice",
    1,
    "Tira un dado: 1–2 nada, 3–4 +3 dinero, 5–6 +5 dinero.",
    "¡Dale!",
  );
  sp(
    "ahorro",
    "Precio de socio",
    "🏷️",
    "bizDiscount",
    2,
    "Reduce en 2 el coste en dinero de tu próximo negocio este turno.",
    "Para ti, menos.",
  );
  sp(
    "datosExtra",
    "Navegación nocturna",
    "🌙",
    "draw",
    4,
    "Consume 1 internet y roba 4 cartas.",
    "A esta hora funciona.",
    "special",
    { cost: vec(3, 1) },
  );
  sp(
    "bote",
    "Hoy se bebe",
    "🥤",
    "collect",
    1,
    "Cada rival te entrega hasta 1 dinero.",
    "Entre todos hacemos una vaca.",
  );
  sp(
    "compra",
    "Compré al por mayor",
    "🛒",
    "gain",
    [0, 5, 0, 0, 0],
    "Consume 2 dinero y recibe 5 comida.",
    "Sale más barato.",
    "special",
    { cost: vec(0, 2) },
  );
  sp(
    "cargalo",
    "Dale carga",
    "⚙️",
    "gain",
    [0, 0, 5, 0, 0],
    "Consume 2 dinero y recibe 5 energía.",
    "Con cuidado.",
    "special",
    { cost: vec(0, 2) },
  );
  sp(
    "conecta",
    "Conexión privilegiada",
    "📶",
    "gain",
    [0, 0, 0, 5, 0],
    "Consume 2 contactos y recibe 5 internet.",
    "Eso es por la izquierda... del router.",
    "special",
    { cost: vec(4, 2) },
  );
  sp(
    "respira",
    "Hoy no hay drama",
    "😌",
    "clean",
    1,
    "Elimina tus bloqueos pendientes y activos.",
    "No me estreses.",
  );
  sp(
    "baraja",
    "Borrón y cuenta nueva",
    "🃏",
    "redraw",
    4,
    "Descarta tu mano restante y roba 4 cartas.",
    "Empezamos de cero.",
  );
  sp(
    "prestamo",
    "Resuelve con lo que hay",
    "🧺",
    "choose",
    2,
    "Elige un recurso y recibe 2.",
    "No hay otra.",
  );
  sp(
    "maleta",
    "Llegó la maleta",
    "✈️",
    "gain",
    [3, 3, 3, 3, 3],
    "Recibe 3 de cada recurso.",
    "Trajo hasta los bombillos.",
    "legend",
  );
  sp(
    "luchador",
    "El verdadero luchador",
    "👑",
    "actions",
    3,
    "Gana 3 acciones.",
    "Aquí hay que inventar.",
    "legend",
  );
  sp(
    "dolares",
    "El que tiene dólares",
    "💵",
    "gain",
    [8, 0, 0, 0, 0],
    "Recibe 8 dinero.",
    "¿A cómo está hoy?",
    "legend",
  );
  sp(
    "siglo",
    "El negocio del siglo",
    "🎰",
    "bigDice",
    1,
    "Tira un dado y recibe el doble en dinero.",
    "Confía en mí.",
    "legend",
  );
  sp(
    "corre",
    "Se formó el corre-corre",
    "🧨",
    "massDiscard",
    1,
    "Cada rival descarta una carta aleatoria.",
    "Recoge que nos vamos.",
    "legend",
  );
  sp(
    "ingenieria",
    "Ingeniería cubana",
    "🧰",
    "freeBiz",
    1,
    "Tu próximo negocio este turno es gratis.",
    "Eso aguanta.",
    "legend",
  );
  sp(
    "rey",
    "El rey de la pacotilla",
    "📦",
    "raid",
    1,
    "Roba hasta una unidad de cada recurso a un rival (admite defensa de robo).",
    "Todo original.",
    "legend",
  );
  sp(
    "intercambio",
    "Cambio de planes",
    "🔀",
    "swap",
    1,
    "Intercambia hasta 3 unidades del recurso elegido con un rival, si ambos tienen alguna.",
    "Negocio redondo.",
    "legend",
  );
  sp(
    "contigo",
    "Cuento contigo",
    "🤜",
    "allyAction",
    1,
    "Tu compañero gana una acción en su próximo turno.",
    "",
    "team",
  );
  sp(
    "juntos",
    "Entre los dos resolvemos",
    "🫱",
    "discount",
    3,
    "Reduce hasta 3 recursos de tu próxima misión este turno.",
    "",
    "team",
  );
  card(
    "cubre",
    "Cúbreme, asere",
    "🛡️",
    "team",
    "Defensa: cancela un sabotaje contra tu compañero.",
    { match: ["*"], allyOnly: true },
  );
  sp(
    "toma",
    "Toma, que te hace falta",
    "🎁",
    "giftCards",
    2,
    "Entrega hasta dos cartas aleatorias de tu mano a tu compañero.",
    "",
    "team",
  );
  sp(
    "doblejugada",
    "Doble jugada",
    "🃏",
    "bothDraw",
    2,
    "Tú y tu compañero robáis dos cartas cada uno.",
    "",
    "team",
  );
  sp(
    "familiar",
    "Negocio familiar",
    "🏪",
    "allyIncome",
    1,
    "Tu compañero cobra sus negocios ahora.",
    "",
    "team",
  );
  sp(
    "relevo",
    "Te cubro el turno",
    "🔁",
    "allyClean",
    1,
    "Elimina los bloqueos pendientes y activos de tu compañero.",
    "",
    "team",
  );
  sp(
    "reparto",
    "Entre panas",
    "🍲",
    "gain",
    [1, 3, 1, 0, 0],
    "Añade dinero, comida y energía a la reserva del equipo.",
    "",
    "team",
  );
  sp(
    "consejo",
    "Consejo de socio",
    "💬",
    "bothDraw",
    1,
    "Ambos compañeros roban una carta.",
    "",
    "team",
  );
  sp(
    "capital",
    "Capital familiar",
    "💰",
    "gain",
    [5, 0, 0, 0, 0],
    "Añade 5 dinero a la reserva.",
    "",
    "team",
  );
  sp(
    "dupla",
    "La dupla",
    "⚡",
    "gain",
    [0, 0, 3, 0, 2],
    "Añade 3 energía y 2 contactos.",
    "",
    "team",
  );
  sp(
    "reunion",
    "Reunión de equipo",
    "📒",
    "allyAction",
    2,
    "Tu compañero gana hasta 2 acciones en su próximo turno.",
    "",
    "team",
  );
  sp(
    "prestacarga",
    "Préstame el cargador",
    "🔌",
    "gain",
    [0, 0, 2, 2, 0],
    "Añade 2 energía y 2 internet.",
    "",
    "team",
  );
  sp(
    "sociedad",
    "Sociedad de barrio",
    "🏘️",
    "bizDiscount",
    3,
    "Reduce en 3 dinero el próximo negocio que construyas este turno.",
    "",
    "team",
  );
  sp(
    "estrategia",
    "Tenemos un plan",
    "🧠",
    "discount",
    2,
    "Reduce hasta 2 recursos de tu próxima misión este turno.",
    "",
    "team",
  );
  const M = [
    ["almuerzo", "Resolver el almuerzo", "🍚", [0, 3, 1, 0, 0], 2],
    ["cumple", "Hacer un cumpleaños", "🎂", [2, 3, 0, 0, 0], 3, "social"],
    ["moto", "Comprar una motorina", "🛵", [6, 0, 0, 0, 0], 3],
    ["telefono", "Conseguir teléfono nuevo", "📱", [4, 0, 0, 0, 2], 3],
    ["fin", "Fiesta de fin de año", "🎊", [4, 5, 2, 0, 0], 5, "social"],
    ["internet", "Internet en la casa", "📡", [3, 0, 0, 4, 0], 4],
    ["apagon", "Sobrevivir al apagón", "🕯️", [0, 2, 4, 0, 0], 3],
    ["negocio", "Montar tu propio negocio", "🏪", [6, 0, 0, 2, 3], 5],
    ["frigo", "Reparar el refrigerador", "🧊", [3, 0, 1, 0, 2], 3],
    ["sen", "Independizarte del SEN", "☀️", [7, 0, 3, 0, 2], 6],
    ["varadero", "Viaje a Varadero", "🏖️", [5, 3, 0, 0, 2], 5],
    ["casa", "Arreglar la casa", "🏠", [5, 0, 0, 0, 3], 4],
    ["cafe", "Café para la visita", "☕", [0, 2, 1, 0, 1], 2, "social"],
    ["agua", "Llenar el tanque", "🚰", [1, 0, 3, 0, 0], 2],
    ["video", "Videollamada familiar", "📲", [0, 0, 1, 3, 0], 2, "social"],
    ["reunion", "Reunión de vecinos", "🪑", [0, 2, 0, 0, 3], 3, "social"],
    ["merienda", "Resolver la merienda", "🥪", [1, 3, 0, 0, 0], 2],
    ["fogon", "Arreglar el fogón", "🔥", [2, 0, 2, 0, 1], 3],
    ["router", "Montar un router", "📶", [2, 0, 1, 2, 0], 3],
    ["pc", "Reparar la computadora", "💻", [3, 0, 1, 2, 0], 3],
    ["techo", "Reparar el techo", "🧱", [4, 0, 0, 0, 3], 4],
    ["carnaval", "Salir de carnaval", "🎭", [2, 3, 0, 0, 2], 4, "social"],
    ["mercado", "Compra del mes", "🛒", [4, 3, 0, 0, 0], 4],
    ["cena", "Cena con amigos", "🍽️", [2, 4, 1, 0, 0], 4, "social"],
    ["bici", "Arreglar la bicicleta", "🚲", [2, 0, 0, 0, 2], 2],
    ["carga", "Cargar todo el barrio", "🔌", [0, 0, 5, 0, 1], 3, "social"],
    ["curso", "Hacer un curso online", "📚", [1, 0, 0, 4, 1], 3],
    ["mudanza", "La mudanza", "📦", [3, 1, 0, 0, 3], 4],
    ["cine", "Cine en casa", "🎬", [0, 2, 2, 2, 0], 3, "social"],
    ["taller", "Montar un taller", "🛠️", [4, 0, 2, 0, 2], 4],
  ].map(([id, n, e, c, p, tag]) => ({ id, n, e, c, p, tag }));
  const CH = [
    [
      "abuela",
      "👵",
      "La abuela",
      "Primera misión con comida de cada turno: −1 comida.",
    ],
    [
      "inventor",
      "🧑‍🔧",
      "El inventor",
      "Una vez por turno convierte 2 recursos en 2 de otro tipo, gratis.",
    ],
    [
      "negociante",
      "🤑",
      "El negociante",
      "+1 dinero al cobrar al menos un negocio al inicio del turno.",
    ],
    [
      "informatico",
      "🧑‍💻",
      "El informático",
      "+1 internet al inicio de cada turno.",
    ],
    [
      "luchador",
      "🗣️",
      "El luchador",
      "Una vez por turno descarta una carta para recibir 2 recursos iguales, gratis.",
    ],
    ["familia", "🧳", "Familia afuera", "+4 dinero cada tres turnos propios."],
    [
      "chismoso",
      "🕵️",
      "El chismoso",
      "Una vez por turno mira una carta aleatoria de un rival, gratis.",
    ],
    ["motorista", "🛵", "El motorista", "+1 acción cada dos turnos propios."],
    [
      "desconfiado",
      "🛡️",
      "El desconfiado",
      "Reduce en 1 la primera pérdida o robo directo de recursos por ronda.",
    ],
    [
      "fiestero",
      "🥳",
      "El fiestero",
      "Las misiones sociales cuestan 1 dinero menos.",
    ],
    ["campesino", "🌱", "El campesino", "+1 comida al inicio de cada turno."],
    [
      "electricista",
      "⚡",
      "El electricista",
      "+1 energía al inicio de cada turno.",
    ],
  ].map(([id, e, n, d]) => ({ id, e, n, d }));
  const SE = [
    [
      "misiones",
      "El que siempre resuelve",
      "Completa 3 misiones públicas.",
      (p) => p.stats.missions >= 3,
    ],
    [
      "negocios",
      "Magnate de barrio",
      "Construye 2 negocios.",
      (p) => p.stats.built >= 2,
    ],
    [
      "dados",
      "El suertudo",
      "Obtén 2 éxitos en apuestas o inventos (resultado 5–6).",
      (p) => p.stats.luck >= 2,
    ],
    [
      "tratos",
      "El diplomático",
      "Cierra 2 negociaciones o favores.",
      (p) => p.stats.trades >= 2,
    ],
    [
      "combo",
      "Cerebro del barrio",
      "Activa 2 combos.",
      (p) => p.stats.combos >= 2,
    ],
    [
      "defensa",
      "A mí no me tumban",
      "Utiliza 2 defensas.",
      (p) => p.stats.defenses >= 2,
    ],
    [
      "variedad",
      "De todo un poco",
      "Juega cartas de 4 categorías diferentes.",
      (p) => p.stats.types.length >= 4,
    ],
    [
      "ataques",
      "El travieso",
      "Juega 3 sabotajes directos.",
      (p) => p.stats.attacks >= 3,
    ],
    [
      "ahorro",
      "El ahorrador",
      "Ten al menos 8 dinero y 3 contactos en tu reserva.",
      (p, s) => s.r[0] >= 8 && s.r[4] >= 3,
    ],
    [
      "balance",
      "Equilibrio perfecto",
      "Ten al menos 4 de cada recurso en tu reserva.",
      (p, s) => s.r.every((n) => n >= 4),
    ],
  ].map(([id, n, d, check]) => ({ id, n, d, check }));
  const EV = [
    ["luz", "⚡", "¡Pusieron la corriente!", "Todos +3 energía.", vec(2, 3)],
    [
      "sen",
      "🕯️",
      "Colapso del SEN",
      "Todos pierden hasta 3 energía.",
      vec(2, -3),
    ],
    [
      "quitipon",
      "🔌",
      "Quitipón",
      "Cada reserva gana o pierde 2 energía al azar.",
    ],
    [
      "pollo",
      "🍗",
      "Sacaron pollo",
      "Obtener comida con carta de recursos o acción básica da +1 esta ronda.",
    ],
    ["ete", "📶", "Promoción de ETECSA", "Todos +3 internet.", vec(3, 3)],
    [
      "container",
      "📦",
      "Llegó el contenedor",
      "Negocios cuestan 2 dinero menos.",
    ],
    ["carnaval", "🎉", "Carnavales", "Todos roban dos cartas."],
    [
      "lluvia",
      "🌧️",
      "Tremendo aguacero",
      "Negocios de transporte no cobran esta ronda.",
    ],
    ["precios", "📈", "Subieron los precios", "Negocios cuestan 2 dinero más."],
    [
      "resuelve",
      "😎",
      "Hoy se resuelve",
      "Todos reciben 2 recursos aleatorios.",
    ],
    [
      "donacion",
      "🎁",
      "Llegaron las donaciones",
      "Reservas con menos puntos ganan 3 recursos aleatorios.",
    ],
    [
      "sinred",
      "📵",
      "ETECSA está caída",
      "No se pueden jugar cartas con coste en internet.",
    ],
    [
      "frio",
      "🧊",
      "Se descongeló el refrigerador",
      "Reservas sin negocio solar pierden hasta 2 comida.",
    ],
    ["remesa", "💸", "Día de remesas", "Todos +2 dinero.", vec(0, 2)],
    ["feria", "🛒", "Feria agropecuaria", "Todos +2 comida.", vec(1, 2)],
    ["vecinos", "🤝", "Reunión del barrio", "Todos +2 contactos.", vec(4, 2)],
    [
      "cobro",
      "🧾",
      "Día de pagar cuentas",
      "Todos pierden hasta 2 dinero.",
      vec(0, -2),
    ],
    [
      "calor",
      "🥵",
      "Tremendo calor",
      "Todos pierden hasta 1 energía.",
      vec(2, -1),
    ],
    ["paquete", "💽", "Paquete recién salido", "Todos roban una carta."],
    [
      "agua",
      "🚰",
      "Llegó el agua",
      "Todos +1 energía y +1 comida.",
      [0, 1, 1, 0, 0],
    ],
    [
      "gas",
      "🔥",
      "Se acabó el gas",
      "Todos pierden hasta 1 comida y 1 energía.",
      [0, -1, -1, 0, 0],
    ],
    ["domingo", "☕", "Domingo tranquilo", "Sin efecto adicional."],
    [
      "pico",
      "🚕",
      "Hora pico",
      "Obtener dinero con carta de recursos o acción básica da +1.",
    ],
    [
      "amistad",
      "🫂",
      "Hoy por ti",
      "Todos +1 contacto y +1 dinero.",
      [1, 0, 0, 0, 1],
    ],
    [
      "apagared",
      "📡",
      "La antena no responde",
      "Todos pierden hasta 2 internet.",
      vec(3, -2),
    ],
  ].map(([id, e, n, d, v]) => ({ id, e, n, d, v }));
  const COM = [
    {
      id: "corriente",
      n: "⚡ La corriente y el frío",
      d: "Juega cartas de recursos que den energía y comida en el mismo turno.",
      reward: " +1 energía y +1 comida",
      check: (p) => p.turn.gains[1] && p.turn.gains[2],
      v: [0, 1, 1, 0, 0],
    },
    {
      id: "negocio",
      n: "💼 Negocio redondo",
      d: "Juega una carta de recursos y construye un negocio en el mismo turno.",
      reward: "+2 dinero",
      check: (p) =>
        p.turn.types.includes("resourceC") && p.turn.types.includes("business"),
      v: vec(0, 2),
    },
    {
      id: "caos",
      n: "🧨 Tremendo corre-corre",
      d: "Juega dos sabotajes en el mismo turno.",
      reward: "+1 acción",
      check: (p) => p.turn.attacks >= 2,
      actions: 1,
    },
    {
      id: "red",
      n: "📡 Red de contactos",
      d: "Juega cartas de recursos que den internet y contactos en el mismo turno.",
      reward: "Roba 1 carta",
      check: (p) => p.turn.gains[3] && p.turn.gains[4],
      draw: 1,
    },
    {
      id: "triple",
      n: "🇨🇺 Aquí se resuelve",
      d: "Juega cartas de tres categorías distintas en el mismo turno.",
      reward: "+2 recursos aleatorios",
      check: (p) => p.turn.types.length >= 3,
      random: 2,
    },
  ];
  const KEY = "resuelve-v1-2026";
  let audioOn = false,
    audioCtx = null;
  function sound() {
    if (!audioOn) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator(),
        a = audioCtx.createGain(),
        t = audioCtx.currentTime;
      o.type = "sine";
      o.frequency.setValueAtTime(440, t);
      o.frequency.exponentialRampToValueAtTime(660, t + 0.07);
      a.gain.setValueAtTime(0.045, t);
      a.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(a);
      a.connect(audioCtx.destination);
      o.start(t);
      o.stop(t + 0.13);
    } catch {}
  }
  let S = null,
    setup = {
      mode: "ffa",
      goal: 10,
      names: ["Jugador 1", "Jugador 2", "Jugador 3", "Jugador 4"],
      chars: ["abuela", "inventor", "negociante", "informatico"],
    },
    tab = "hand",
    toastTimer,
    modalFn = null,
    saveOK = true;
  const $ = (id) => document.getElementById(id);
  const P = (i) => S.players[i],
    A = () => P(S.active),
    G = (i) => S.groups[P(i).group],
    g = () => G(S.active),
    playerName = (i) => P(i).name,
    groupName = (i) => S.groups[i].name,
    event = () => EV.find((e) => e.id === S.event),
    ch = (p) => CH.find((c) => c.id === p.char),
    mission = (id) => M.find((m) => m.id === id),
    secret = (p) => SE.find((s) => s.id === p.secret),
    allies = (i) =>
      S.players
        .map((_, j) => j)
        .filter((j) => j !== i && P(j).group === P(i).group),
    rivals = (i) =>
      S.players.map((_, j) => j).filter((j) => P(j).group !== P(i).group),
    rivalGroups = (i) => [...new Set(rivals(i).map((j) => P(j).group))];
  const newTurn = () => ({
    gains: Z(),
    types: [],
    attacks: 0,
    combos: [],
    invent: false,
    bet: false,
    ability: false,
    grandma: false,
    discount: 0,
    bizDiscount: 0,
    freeBiz: false,
    tradeBoost: 0,
  });
  const newStats = () => ({
    missions: 0,
    built: 0,
    luck: 0,
    trades: 0,
    combos: 0,
    defenses: 0,
    types: [],
    attacks: 0,
  });
  const status = () => ({ slow: 0, offline: 0, missionBlock: 0, bonus: 0 });
  function save() {
    if (server) return;
    try {
      if (S) localStorage.setItem(KEY, JSON.stringify(S));
      saveOK = true;
    } catch (e) {
      saveOK = false;
    }
  }
  function saved() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      return s &&
        s.version === 1 &&
        Array.isArray(s.players) &&
        s.players.length >= 2 &&
        Array.isArray(s.groups)
        ? s
        : null;
    } catch {
      return null;
    }
  }
  function log(t) {
    S.log.unshift(`R${S.round} · ${t}`);
    if (S.log.length > 150) S.log.pop();
  }
  function toast(t) {
    if (server) {
      server.message = t;
      return;
    }
    $("toast").textContent = t;
    $("toast").classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 3200);
  }
  function changed(t) {
    if (t) log(t);
    save();
    render();
    if (t) toast(t);
  }
  function roll() {
    return 1 + Math.floor(Math.random() * 6);
  }
  function add(group, v) {
    group.r = group.r.map((n, i) => Math.max(0, n + v[i]));
  }
  function affordable(group, v) {
    return group.r.every((n, i) => n >= v[i]);
  }
  function pay(group, v) {
    if (!affordable(group, v)) return false;
    add(
      group,
      v.map((n) => -n),
    );
    return true;
  }
  function loss(group, v) {
    const actual = v.map((n, i) => Math.min(Math.max(0, n), group.r[i]));
    pay(group, actual);
    return actual;
  }
  function randomResources(group, n) {
    const v = Z();
    for (let k = 0; k < n; k++) v[Math.floor(Math.random() * 5)]++;
    add(group, v);
    return v;
  }
  function randomLoss(group, n) {
    const v = Z();
    for (let k = 0; k < n; k++) {
      const opts = group.r
        .map((r, i) => (r > 0 ? i : -1))
        .filter((i) => i >= 0);
      if (!opts.length) break;
      const i = pick(opts);
      group.r[i]--;
      v[i]++;
    }
    return v;
  }
  function makeDeck(mode, n) {
    const base = Object.values(C)
      .filter((c) => c.t !== "team" || mode === "team")
      .flatMap((c) =>
        Array(
          c.t === "legend"
            ? 1
            : c.t === "defense" || c.t === "resourceC"
              ? 3
              : 2,
        ).fill(c.id),
      );
    return sh(
      Array.from(
        { length: Math.max(1, Math.ceil((n * 12) / base.length)) },
        () => base,
      ).flat(),
    );
  }
  function draw(i, n) {
    let k = 0;
    for (; k < n; k++) {
      if (!S.deck.length) {
        if (!S.discard.length) break;
        S.deck = sh(S.discard);
        S.discard = [];
      }
      P(i).hand.push(S.deck.pop());
    }
    return k;
  }
  function discard(i, index) {
    const id = P(i).hand.splice(index, 1)[0];
    if (id) S.discard.push(id);
    return id;
  }
  function discardRandom(i, n) {
    let count = 0;
    while (n-- && P(i).hand.length) {
      discard(i, Math.floor(Math.random() * P(i).hand.length));
      count++;
    }
    return count;
  }
  function revealMission() {
    if (!S.missionDeck.length) {
      S.missionDeck = sh(
        M.map((m) => m.id).filter((id) => !S.missions.includes(id)),
      );
    }
    return S.missionDeck.pop();
  }
  function start() {
    const mode = setup.mode,
      n = mode === "team" ? 4 : setup.names.length;
    if (n < 2 || setup.names.some((x) => !x.trim()))
      return toast("Escribe un nombre para cada jugador.");
    const names = setup.names.slice(0, n).map((x) => x.trim());
    if (new Set(names.map((x) => x.toLowerCase())).size !== n)
      return toast("Usa nombres diferentes.");
    const groups =
      mode === "team"
        ? [
            { name: "Equipo Azul", r: [4, 4, 4, 4, 4], score: 0 },
            { name: "Equipo Rojo", r: [4, 4, 4, 4, 4], score: 0 },
          ]
        : names.map((name) => ({ name, r: [2, 2, 2, 2, 2], score: 0 }));
    const secrets = sh(SE.map((s) => s.id));
    S = {
      version: 1,
      mode,
      goal: Math.max(3, Math.min(99, Number(setup.goal) || 10)),
      round: 1,
      active: 0,
      actions: 0,
      phase: "gate",
      gateTo: "turn",
      event: null,
      eventDeck: sh(EV.map((e) => e.id)),
      players: names.map((name, i) => ({
        name,
        group: mode === "team" ? i % 2 : i,
        char: setup.chars[i] || CH[i % CH.length].id,
        hand: [],
        business: [],
        secret: secrets[i % secrets.length],
        secretDone: false,
        turns: 0,
        stats: newStats(),
        turn: newTurn(),
        pending: status(),
        live: status(),
        guardRound: 0,
      })),
      groups,
      deck: makeDeck(mode, n),
      discard: [],
      missions: [],
      missionDeck: sh(M.map((m) => m.id)),
      log: [],
      favors: [],
      pending: null,
      winners: [],
      nextFavor: 1,
    };
    for (let i = 0; i < n; i++) draw(i, 5);
    for (let k = 0; k < 4; k++) S.missions.push(revealMission());
    newEvent();
    beginTurn();
    tab = "hand";
    save();
    render();
  }
  function newEvent() {
    if (!S.eventDeck.length)
      S.eventDeck = sh(EV.map((e) => e.id).filter((id) => id !== S.event));
    S.event = S.eventDeck.pop();
    const e = event();
    log(`${e.e} ${e.n}: ${e.d}`);
    if (e.v) S.groups.forEach((s) => add(s, e.v));
    switch (e.id) {
      case "quitipon":
        S.groups.forEach((s) => {
          const v = pick([-2, 2]);
          add(s, vec(2, v));
          log(`${s.name}: ${v > 0 ? "+" : ""}${v} energía.`);
        });
        break;
      case "carnaval":
        S.players.forEach((_, i) => draw(i, 2));
        break;
      case "paquete":
        S.players.forEach((_, i) => draw(i, 1));
        break;
      case "resuelve":
        S.groups.forEach((s) => randomResources(s, 2));
        break;
      case "donacion": {
        const min = Math.min(...S.groups.map((s) => s.score));
        S.groups
          .filter((s) => s.score === min)
          .forEach((s) => randomResources(s, 3));
        break;
      }
      case "frio":
        S.groups.forEach((s, j) => {
          if (
            !S.players.some(
              (p) =>
                p.group === j &&
                p.business.some((b) => b.id === "solar" && !b.suspended),
            )
          )
            loss(s, vec(1, 2));
        });
        break;
    }
  }
  function income(i, initial = false) {
    const p = P(i),
      s = G(i);
    let count = 0;
    for (const b of p.business) {
      const c = C[b.id];
      if (b.suspended) {
        if (initial) b.suspended--;
        continue;
      }
      if (c.transport && S.event === "lluvia") continue;
      if (c.upkeep && !pay(s, vec(3, 1))) continue;
      add(s, c.v);
      count++;
      log(`${p.name} cobra ${fmt(c.v)} de ${c.n}.`);
    }
    return count;
  }
  function beginTurn() {
    const p = A();
    p.turns++;
    p.turn = newTurn();
    p.live = { ...p.pending };
    p.pending = status();
    S.actions =
      Math.max(1, 3 - p.live.slow) +
      p.live.bonus +
      (p.char === "motorista" && p.turns % 2 === 0 ? 1 : 0);
    const k = income(S.active, true);
    if (p.char === "negociante" && k) add(g(), vec(0, 1));
    if (p.char === "informatico") add(g(), vec(3, 1));
    if (p.char === "familia" && p.turns % 3 === 0) add(g(), vec(0, 4));
    if (p.char === "campesino") add(g(), vec(1, 1));
    if (p.char === "electricista") add(g(), vec(2, 1));
    draw(S.active, 2);
    S.phase = "gate";
    S.gateTo = "turn";
    S.pending = null;
    log(`Turno de ${p.name}.`);
  }
  function gate(to) {
    S.phase = "gate";
    S.gateTo = to;
    save();
    render();
    window.scrollTo(0, 0);
  }
  function openGate() {
    S.phase = S.gateTo;
    tab = "hand";
    save();
    render();
    window.scrollTo(0, 0);
  }
  function finish() {
    if (A().hand.length > 7) {
      tab = "hand";
      render();
      return toast("Descarta hasta quedarte con 7 cartas.");
    }
    if (S.active === S.players.length - 1) {
      const high = Math.max(...S.groups.map((s) => s.score));
      if (high >= S.goal) {
        S.winners = S.groups
          .map((s, i) => (s.score === high ? i : -1))
          .filter((i) => i >= 0);
        S.phase = "end";
        save();
        render();
        return;
      }
      S.round++;
      S.active = 0;
      newEvent();
    } else S.active++;
    beginTurn();
    tab = "hand";
    save();
    render();
    window.scrollTo(0, 0);
  }
  function spend() {
    if (S.phase !== "turn" || S.actions < 1) {
      toast("No tienes acciones disponibles.");
      return false;
    }
    S.actions--;
    return true;
  }
  function record(c) {
    const p = A();
    if (!p.turn.types.includes(c.t)) p.turn.types.push(c.t);
    if (!p.stats.types.includes(c.t)) p.stats.types.push(c.t);
    if (c.t === "resourceC")
      c.v.forEach((v, i) => {
        if (v > 0) p.turn.gains[i] = 1;
      });
    if (c.t === "attack") {
      p.turn.attacks++;
      p.stats.attacks++;
    }
    for (const combo of COM) {
      if (!p.turn.combos.includes(combo.id) && combo.check(p)) {
        p.turn.combos.push(combo.id);
        p.stats.combos++;
        if (combo.v) add(g(), combo.v);
        if (combo.actions) S.actions += combo.actions;
        if (combo.draw) draw(S.active, combo.draw);
        if (combo.random) randomResources(g(), combo.random);
        log(`${p.name} activa ${combo.n}: ${combo.reward}.`);
      }
    }
  }
  function discount(v, n) {
    const out = [...v];
    while (n-- > 0 && sum(out)) {
      const i = out.reduce((best, x, j) => (x > out[best] ? j : best), 0);
      out[i]--;
    }
    return out;
  }
  function missionCost(m) {
    let v = [...m.c];
    if (A().char === "abuela" && !A().turn.grandma && v[1]) v[1]--;
    if (A().char === "fiestero" && m.tag === "social")
      v[0] = Math.max(0, v[0] - 1);
    return discount(v, A().turn.discount);
  }
  function businessCost(c) {
    if (A().turn.freeBiz) return Z();
    const v = [...c.cost];
    v[0] = Math.max(
      0,
      v[0] +
        (S.event === "precios" ? 2 : S.event === "container" ? -2 : 0) -
        A().turn.bizDiscount,
    );
    return v;
  }
  function blockedInternet(v) {
    return v && v[3] > 0 && (S.event === "sinred" || A().live.offline);
  }
  function playCost(c) {
    return c.t === "business" ? businessCost(c) : c.cost || Z();
  }
  function validPlay(c) {
    if (S.actions < 1 || c.match) return false;
    if (c.t === "business" && A().business.length >= 2) return false;
    if (blockedInternet(playCost(c))) return false;
    return affordable(g(), playCost(c));
  }
  function takeCard(index) {
    const c = C[A().hand[index]];
    if (!c || !validPlay(c) || !spend()) return null;
    pay(g(), playCost(c));
    if (c.t === "business") {
      A().hand.splice(index, 1);
      A().business.push({ id: c.id, suspended: 0 });
      A().stats.built++;
      A().turn.freeBiz = false;
      A().turn.bizDiscount = 0;
    } else discard(S.active, index);
    record(c);
    return c;
  }
  function complete(id) {
    const m = mission(id);
    if (
      !m ||
      !S.missions.includes(id) ||
      A().live.missionBlock ||
      !affordable(g(), missionCost(m)) ||
      !spend()
    )
      return;
    pay(g(), missionCost(m));
    if (A().char === "abuela" && m.c[1]) A().turn.grandma = true;
    A().turn.discount = 0;
    g().score += m.p;
    A().stats.missions++;
    S.missions = S.missions.filter((x) => x !== id);
    S.missions.push(revealMission());
    changed(`${A().name} completa ${m.n}: +${m.p} ⭐.`);
  }
  function claimSecret() {
    const p = A(),
      s = secret(p);
    if (p.secretDone || !s.check(p, g()) || !spend()) return;
    p.secretDone = true;
    g().score += 2;
    changed(`${p.name} completa una misión secreta: +2 ⭐.`);
  }
  function attackTags(c) {
    const tags = [c.k];
    if (["loss", "steal"].includes(c.k))
      c.v.forEach((n, i) => {
        if (n > 0)
          tags.push(["money", "food", "energy", "internet", "contacts"][i]);
      });
    return tags;
  }
  function matches(c, attack, ally = false) {
    return (
      c.match &&
      (!c.allyOnly || ally) &&
      (c.match.includes("*") ||
        c.match.some((x) => attackTags(attack).includes(x)))
    );
  }
  function startAttack(c, target) {
    S.pending = {
      kind: "attack",
      attacker: S.active,
      target,
      reactor: target,
      attack: c,
      allyStage: false,
    };
    log(`${A().name} lanza ${c.n} contra ${playerName(target)}.`);
    gate("reaction");
  }
  function applyAttack(c, from, target) {
    const p = P(target),
      s = G(target);
    let msg = "";
    switch (c.k) {
      case "loss":
      case "steal": {
        let v = [...c.v];
        if (
          p.char === "desconfiado" &&
          p.guardRound !== S.round &&
          v.some((n, i) => n > 0 && s.r[i] > 0)
        ) {
          const i = v.findIndex((n, i) => n > 0 && s.r[i] > 0);
          v[i]--;
          p.guardRound = S.round;
        }
        const a = loss(s, v);
        if (c.k === "steal") add(G(from), a);
        msg = (c.k === "steal" ? "Roba " : "Pierde ") + fmt(a);
        break;
      }
      case "slow":
        p.pending.slow = Math.min(2, p.pending.slow + c.v);
        msg = "−1 acción pendiente";
        break;
      case "offline":
        p.pending.offline = 1;
        msg = "bloqueo de internet";
        break;
      case "missionBlock":
        p.pending.missionBlock = 1;
        msg = "misiones públicas bloqueadas";
        break;
      case "discard":
        msg = `descarta ${discardRandom(target, c.v)} carta(s)`;
        break;
      case "suspend": {
        const opts = p.business.filter((b) => !b.suspended);
        if (opts.length) {
          const b = pick(opts);
          b.suspended = 1;
          msg = `${C[b.id].n} suspendido`;
        } else msg = "sin negocio disponible";
        break;
      }
    }
    log(`${playerName(target)}: ${msg || "sin efecto"}.`);
  }
  function resolveAttack(index) {
    const a = S.pending;
    if (!a || a.kind !== "attack" || S.phase !== "reaction") return;
    const p = P(a.reactor);
    if (index !== null) {
      const c = C[p.hand[index]];
      if (!c || !matches(c, a.attack, a.allyStage)) return;
      discard(a.reactor, index);
      p.stats.defenses++;
      if (!p.stats.types.includes(c.t)) p.stats.types.push(c.t);
      log(`${p.name} usa ${c.n}.`);
      if (c.reflect) applyAttack(a.attack, a.target, a.attacker);
      S.pending = null;
      gate("turn");
      return;
    }
    if (!a.allyStage && allies(a.target).length) {
      a.reactor = allies(a.target)[0];
      a.allyStage = true;
      gate("reaction");
      return;
    }
    applyAttack(a.attack, a.attacker, a.target);
    S.pending = null;
    gate("turn");
  }
  function closeModal() {
    modalFn = null;
    $("modal").innerHTML = "";
  }
  function dialog(title, html, fn, confirm = "Confirmar") {
    modalFn = fn;
    $("modal").innerHTML =
      `<div class="overlay"><section class="dialog" role="dialog" aria-modal="true"><div class="row between"><h2>${esc(title)}</h2><button class="small" data-act="close">✕</button></div>${html}<div class="row"><button data-act="close">Cancelar</button><button class="primary" data-act="confirm">${esc(confirm)}</button></div></section></div>`;
  }
  function select(id, opts) {
    return `<select id="${id}">${opts.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join("")}</select>`;
  }
  function rselect(id) {
    return select(
      id,
      R.map((n, i) => [i, E[i] + " " + n]),
    );
  }
  function targetSelect(id = "target", arr = rivals(S.active)) {
    return select(
      id,
      arr.map((i) => [
        i,
        playerName(i) + (S.mode === "team" ? " · " + G(i).name : ""),
      ]),
    );
  }
  const val = (id) => Number($(id).value);
  const integer = (id) => Math.floor(val(id));
  function choice(title, desc, fn) {
    dialog(title, `<p>${esc(desc)}</p>${rselect("resource")}`, () => {
      const i = val("resource");
      closeModal();
      fn(i);
    });
  }
  function targetChoice(title, desc, fn) {
    dialog(title, `<p>${esc(desc)}</p>${targetSelect()}`, () => {
      const i = val("target");
      closeModal();
      fn(i);
    });
  }
  function play(index) {
    const c = C[A().hand[index]];
    if (!c || !validPlay(c)) return toast("No puedes jugar esta carta ahora.");
    if (c.t === "attack" || c.k === "raid") {
      return targetChoice(c.n, c.d, (target) => {
        if (!takeCard(index)) return;
        startAttack(
          c.k === "raid" ? { ...c, k: "steal", v: [1, 1, 1, 1, 1] } : c,
          target,
        );
      });
    }
    if (c.k === "choose")
      return choice(c.n, c.d, (i) => {
        if (takeCard(index)) {
          add(g(), vec(i, c.v));
          changed(`${A().name} juega ${c.n}.`);
        }
      });
    if (c.k === "convert") {
      return convertDialog(c.n, c.v, (from, to, n) => {
        if (takeCard(index)) {
          pay(g(), vec(from, n));
          add(g(), vec(to, n));
          changed(`${A().name} juega ${c.n}.`);
        }
      });
    }
    if (c.k === "scout")
      return targetChoice(c.n, c.d, (target) => {
        if (takeCard(index)) {
          const seen = pick(P(target).hand);
          log(`${A().name} usa ${c.n}.`);
          save();
          render();
          privateInfo(
            "Radio Bemba",
            seen
              ? `${playerName(target)} tiene: ${C[seen].n}.`
              : "Ese rival no tiene cartas.",
          );
        }
      });
    if (c.k === "swap") {
      return dialog(
        c.n,
        `<p>${esc(c.d)}</p>${targetSelect()}${rselect("resource")}`,
        () => {
          const t = val("target"),
            i = val("resource");
          if (!g().r[i] || !G(t).r[i])
            return toast("Ambos necesitan ese recurso.");
          closeModal();
          if (takeCard(index)) {
            const a = Math.min(3, g().r[i]),
              b = Math.min(3, G(t).r[i]);
            add(g(), vec(i, b - a));
            add(G(t), vec(i, a - b));
            changed(`${A().name} intercambia ${E[i]} con ${playerName(t)}.`);
          }
        },
      );
    }
    if (!takeCard(index)) return;
    const p = A(),
      ally = allies(S.active)[0];
    switch (c.t) {
      case "resourceC":
        add(g(), c.v);
        if (S.event === "pollo" && c.v[1]) add(g(), vec(1, 1));
        if (S.event === "pico" && c.v[0]) add(g(), vec(0, 1));
        break;
      case "business":
        break;
      default:
        switch (c.k) {
          case "actions":
            S.actions += c.v;
            break;
          case "discount":
            p.turn.discount = Math.min(5, p.turn.discount + c.v);
            break;
          case "income":
            income(S.active);
            break;
          case "draw":
            draw(S.active, c.v);
            break;
          case "tradeBoost":
            p.turn.tradeBoost += c.v;
            break;
          case "dice": {
            const d = roll();
            if (d >= 5) p.stats.luck++;
            add(g(), vec(0, d >= 5 ? 5 : d >= 3 ? 3 : 0));
            log(`Dado: ${d}.`);
            break;
          }
          case "bigDice": {
            const d = roll();
            if (d >= 5) p.stats.luck++;
            add(g(), vec(0, d * 2));
            log(`Dado: ${d}.`);
            break;
          }
          case "bizDiscount":
            p.turn.bizDiscount += c.v;
            break;
          case "collect":
            rivalGroups(S.active).forEach((j) =>
              add(g(), loss(S.groups[j], vec(0, 1))),
            );
            break;
          case "gain":
            add(g(), c.v);
            break;
          case "clean":
            p.pending = status();
            p.live = status();
            break;
          case "redraw":
            while (p.hand.length) discard(S.active, 0);
            draw(S.active, c.v);
            break;
          case "massDiscard":
            rivals(S.active).forEach((j) => discardRandom(j, c.v));
            break;
          case "freeBiz":
            p.turn.freeBiz = true;
            break;
          case "allyAction":
            if (ally !== undefined)
              P(ally).pending.bonus = Math.min(3, P(ally).pending.bonus + c.v);
            break;
          case "giftCards":
            if (ally !== undefined)
              for (let k = 0; k < c.v && p.hand.length; k++)
                P(ally).hand.push(
                  p.hand.splice(
                    Math.floor(Math.random() * p.hand.length),
                    1,
                  )[0],
                );
            break;
          case "bothDraw":
            draw(S.active, c.v);
            if (ally !== undefined) draw(ally, c.v);
            break;
          case "allyIncome":
            if (ally !== undefined) income(ally);
            break;
          case "allyClean":
            if (ally !== undefined) {
              P(ally).pending = status();
              P(ally).live = status();
            }
            break;
        }
    }
    changed(`${p.name} juega ${c.n}.`);
  }
  function privateInfo(title, desc) {
    $("modal").innerHTML =
      `<div class="overlay"><section class="dialog"><h2>${esc(title)}</h2><p>${esc(desc)}</p><p class="muted">Solo para tus ojos.</p><button class="primary" data-act="close">Entendido</button></section></div>`;
  }
  function convertDialog(title, max, fn) {
    dialog(
      title,
      `<label>Entregas</label>${rselect("from")}<label>Recibes</label>${rselect("to")}<label>Cantidad (máx. ${max})</label><input id="amount" type="number" min="1" max="${max}" value="${max}">`,
      () => {
        const from = val("from"),
          to = val("to"),
          n = integer("amount");
        if (
          from === to ||
          !Number.isFinite(n) ||
          n < 1 ||
          n > max ||
          g().r[from] < n
        )
          return toast("Elige recursos distintos y una cantidad disponible.");
        closeModal();
        fn(from, to, n);
      },
    );
  }
  function gather() {
    choice(
      "Conseguir recurso",
      "Gasta 1 acción para conseguir un recurso.",
      (i) => {
        if (!spend()) return;
        const n =
          (i === 1 && S.event === "pollo") || (i === 0 && S.event === "pico")
            ? 2
            : 1;
        add(g(), vec(i, n));
        changed(`${A().name} consigue ${n} ${R[i].toLowerCase()}.`);
      },
    );
  }
  function invent() {
    if (A().turn.invent || !spend()) return;
    A().turn.invent = true;
    const d = roll();
    if (d >= 5) A().stats.luck++;
    let t = "";
    switch (d) {
      case 1:
        t = "Pierdes " + fmt(randomLoss(g(), 2));
        break;
      case 2:
        t = "No resolviste nada";
        break;
      case 3:
        t = "Ganas " + fmt(randomResources(g(), 1));
        break;
      case 4:
        t = "Ganas " + fmt(randomResources(g(), 2));
        break;
      case 5:
        draw(S.active, 2);
        t = "Robas 2 cartas";
        break;
      case 6:
        t = "Ganas " + fmt(randomResources(g(), 3)) + " y recuperas la acción";
        S.actions++;
        break;
    }
    log(`${A().name} inventa: dado ${d}. ${t}.`);
    save();
    render();
    privateInfo("🎲 Sacaste un " + d, t);
  }
  function bet() {
    if (A().turn.bet || S.actions < 1) return;
    dialog(
      "La apuesta del barrio",
      "<p>Apuesta 1–3 unidades de un recurso. Dado 1–3: pierdes la apuesta; 4: recuperas; 5–6: recibes el triple (beneficio neto del doble).</p>" +
        rselect("resource") +
        '<label>Cantidad</label><input id="amount" type="number" min="1" max="3" value="1">',
      () => {
        const i = val("resource"),
          n = integer("amount");
        if (!Number.isFinite(n) || n < 1 || n > 3 || g().r[i] < n)
          return toast("No tienes esa cantidad.");
        closeModal();
        if (!spend()) return;
        A().turn.bet = true;
        pay(g(), vec(i, n));
        const d = roll(),
          payout = d >= 5 ? 3 * n : d === 4 ? n : 0;
        if (d >= 5) A().stats.luck++;
        add(g(), vec(i, payout));
        const result = `Dado ${d}: ${payout > n ? "ganaste " + (payout - n) : payout === n ? "recuperaste la apuesta" : "perdiste " + n} ${R[i].toLowerCase()}.`;
        log(`${A().name} apuesta: ${result}`);
        save();
        render();
        privateInfo("🎲 La apuesta", result);
      },
    );
  }
  function ability() {
    const p = A();
    if (p.turn.ability) return;
    switch (p.char) {
      case "inventor":
        return convertDialog("Habilidad: El inventor", 2, (a, b, n) => {
          if (n !== 2)
            return toast("La habilidad convierte exactamente 2 recursos.");
          pay(g(), vec(a, 2));
          add(g(), vec(b, 2));
          p.turn.ability = true;
          changed(`${p.name} usa su habilidad.`);
        });
      case "luchador":
        if (!p.hand.length) return toast("Necesitas una carta.");
        return dialog(
          "Habilidad: El luchador",
          `<label>Descarta</label>${select(
            "discard",
            p.hand.map((id, i) => [i, C[id].n]),
          )}<label>Recibe dos unidades</label>${rselect("resource")}`,
          () => {
            const i = val("discard"),
              r = val("resource");
            closeModal();
            discard(S.active, i);
            add(g(), vec(r, 2));
            p.turn.ability = true;
            changed(`${p.name} usa su habilidad.`);
          },
        );
      case "chismoso":
        return targetChoice(
          "Habilidad: El chismoso",
          "Mira una carta aleatoria de un rival.",
          (i) => {
            p.turn.ability = true;
            const id = pick(P(i).hand);
            save();
            render();
            privateInfo(
              "👀 Información privada",
              id ? `${playerName(i)} tiene ${C[id].n}.` : "No tiene cartas.",
            );
          },
        );
    }
  }
  function trade() {
    if (S.actions < 1) return;
    dialog(
      "Mesa de negociación",
      `<label>Con quién</label>${targetSelect(
        "target",
        S.players.map((_, i) => i).filter((i) => i !== S.active),
      )}<label>Ofreces</label>${select("offer", [...R.map((n, i) => ["r" + i, E[i] + " " + n]), ...A().hand.map((id, i) => ["c" + i, "🃏 " + C[id].n])])}<label>Cantidad (1 si es carta)</label><input id="offerN" type="number" min="1" max="20" value="1"><label>Pides</label>${select("request", [...R.map((n, i) => ["r" + i, E[i] + " " + n]), ["c", "🃏 Una carta elegida por la otra persona"]])}<label>Cantidad (1 si es carta)</label><input id="requestN" type="number" min="1" max="20" value="1">`,
      () => {
        const target = val("target"),
          o = $("offer").value,
          r = $("request").value,
          on = o[0] === "c" ? 1 : integer("offerN"),
          rn = r[0] === "c" ? 1 : integer("requestN");
        if (
          !Number.isFinite(on) ||
          !Number.isFinite(rn) ||
          on < 1 ||
          rn < 1 ||
          on > 20 ||
          rn > 20
        )
          return toast("Cantidades entre 1 y 20.");
        if (P(target).group === A().group && (o[0] === "r" || r[0] === "r"))
          return toast("Ya compartís recursos. Intercambiad cartas.");
        if (o[0] === "r" && g().r[+o[1]] < on)
          return toast("No tienes lo ofrecido.");
        if (r[0] === "r" && G(target).r[+r[1]] < rn)
          return toast("El otro jugador no tiene lo solicitado.");
        if (o[0] === "r" && o === r)
          return toast("Intercambia recursos distintos.");
        closeModal();
        S.pending = { kind: "trade", from: S.active, target, o, r, on, rn };
        gate("trade");
      },
      "Enviar oferta",
    );
  }
  function offerText(a, side) {
    const code = side === "o" ? a.o : a.r,
      n = side === "o" ? a.on : a.rn;
    return code[0] === "r"
      ? `${n} ${E[+code[1]]} ${R[+code[1]]}`
      : side === "o"
        ? `🃏 ${C[P(a.from).hand[+code.slice(1)]].n}`
        : "🃏 Una carta a elección";
  }
  function tradeResolve(accept) {
    const a = S.pending;
    if (!a || a.kind !== "trade") return;
    if (accept) {
      const from = P(a.from),
        target = P(a.target),
        f = G(a.from),
        t = G(a.target);
      const j = a.r[0] === "c" ? val("tradeCard") : -1;
      if (a.r[0] === "c" && (!target.hand[j] || j < 0))
        return toast("Selecciona una carta.");
      if (a.o[0] === "r") {
        if (f.r[+a.o[1]] < a.on) return;
        pay(f, vec(+a.o[1], a.on));
        add(t, vec(+a.o[1], a.on));
      }
      const offered =
        a.o[0] === "c" ? from.hand.splice(+a.o.slice(1), 1)[0] : null;
      if (a.r[0] === "r") {
        pay(t, vec(+a.r[1], a.rn));
        add(f, vec(+a.r[1], a.rn));
      } else from.hand.push(target.hand.splice(j, 1)[0]);
      if (offered) target.hand.push(offered);
      S.actions--;
      from.stats.trades++;
      target.stats.trades++;
      if (from.turn.tradeBoost) {
        add(f, vec(0, from.turn.tradeBoost));
        from.turn.tradeBoost = 0;
      }
      log(`${from.name} y ${target.name} cierran un trato.`);
    } else
      log(`${playerName(a.target)} rechaza el trato de ${playerName(a.from)}.`);
    S.pending = null;
    gate("turn");
  }
  function favor() {
    if (S.actions < 1) return;
    dialog(
      "Me debes un favor",
      `<p>Presta 1–3 recursos a un rival. Si acepta, se registra una deuda pública. Puede devolverla voluntariamente en su turno y ambos reciben +1 contacto. No se pierde puntuación por incumplir.</p><label>Prestatario</label>${targetSelect()}<label>Recurso</label>${rselect("resource")}<label>Cantidad</label><input id="amount" type="number" min="1" max="3" value="1">`,
      () => {
        const target = val("target"),
          r = val("resource"),
          n = integer("amount");
        if (!Number.isFinite(n) || n < 1 || n > 3 || g().r[r] < n)
          return toast("Cantidad no disponible.");
        if (
          S.favors.some(
            (f) => !f.done && f.from === S.active && f.to === target,
          )
        )
          return toast("Ya tienes un favor pendiente con esa persona.");
        closeModal();
        S.pending = { kind: "favor", from: S.active, target, r, n };
        gate("favor");
      },
      "Ofrecer favor",
    );
  }
  function favorResolve(yes) {
    const a = S.pending;
    if (!a || a.kind !== "favor") return;
    if (yes) {
      pay(G(a.from), vec(a.r, a.n));
      add(G(a.target), vec(a.r, a.n));
      S.actions--;
      S.favors.push({
        id: S.nextFavor++,
        from: a.from,
        to: a.target,
        r: a.r,
        n: a.n,
        done: false,
      });
      P(a.from).stats.trades++;
      P(a.target).stats.trades++;
      log(
        `${playerName(a.target)} acepta un favor de ${playerName(a.from)}: ${a.n} ${R[a.r]}.`,
      );
    } else log(`${playerName(a.target)} rechaza el favor.`);
    S.pending = null;
    gate("turn");
  }
  function repay(id) {
    const f = S.favors.find((x) => x.id === id && !x.done && x.to === S.active);
    if (!f || !affordable(g(), vec(f.r, f.n))) return;
    pay(g(), vec(f.r, f.n));
    add(G(f.from), vec(f.r, f.n));
    add(g(), vec(4, 1));
    add(G(f.from), vec(4, 1));
    f.done = true;
    changed(
      `${A().name} devuelve el favor a ${playerName(f.from)}. Ambos +1 contacto.`,
    );
  }
  const kind = {
    resourceC: "Recursos",
    attack: "Sabotaje",
    defense: "Defensa",
    business: "Negocio",
    special: "Especial",
    legend: "✦ Legendaria",
    team: "Equipo",
    mission: "Misión",
  };
  const btn = (a, t, d = false, cl = "", extra = "") =>
    `<button data-act="${a}" ${extra} class="${cl}" ${d ? "disabled" : ""}>${t}</button>`;
  function cardUI(c, action, disabled = false, extra = "", desc = c.d) {
    return `<article class="card ${c.t}"><span class="kind">${kind[c.t]}</span><div class="art">${c.e}</div><h3>${esc(c.n)}</h3><p>${esc(desc)}</p>${c.q ? `<span class="flavor">«${esc(c.q)}»</span>` : ""}${extra}${action ? btn(action.act, action.label, disabled, "primary", action.extra || "") : ""}</article>`;
  }
  function resources(s) {
    return `<div class="resources">${R.map((n, i) => `<div class="resource"><span>${E[i]}</span><b>${s.r[i]}</b><small>${n}</small></div>`).join("")}</div>`;
  }
  function roster() {
    return `<div class="players">${S.groups
      .map(
        (s, j) =>
          `<div class="player ${P(S.active).group === j ? "active" : ""}"><div class="row between"><b>${esc(s.name)}</b><span class="gold">⭐ ${s.score}/${S.goal}</span></div>${
            S.mode === "team"
              ? `<small>${S.players
                  .filter((p) => p.group === j)
                  .map((p) => esc(p.name))
                  .join(" · ")}</small>`
              : ""
          }<div class="progress"><i style="width:${Math.min(100, (s.score / S.goal) * 100)}%"></i></div><small>${fmt(s.r)} · ${S.players.filter((p) => p.group === j).reduce((n, p) => n + p.hand.length, 0)} 🃏</small></div>`,
      )
      .join("")}</div>`;
  }
  function hero() {
    return `<header class="hero stack"><div class="row"><span class="flag"></span><span class="eyebrow">Juego de cartas · edición 01</span></div><h1>RESUELVE<span class="gold">.</span></h1><p>El arte de sobrevivir en Cuba.</p><small>El que no inventa, no resuelve.</small></header>`;
  }
  function setupView() {
    const old = saved();
    return `<div class="stack">${hero()}<section class="panel stack"><h2>Nueva partida</h2><label>Modalidad</label><div class="split">${btn("mode", "Todos contra todos", false, setup.mode === "ffa" ? "primary" : "", 'data-value="ffa"')}${btn("mode", "2 vs. 2", false, setup.mode === "team" ? "primary" : "", 'data-value="team"')}</div><div class="row between"><div><label>Meta de inventiva ⭐</label><input id="goal" type="number" min="3" max="99" value="${setup.goal}"></div>${setup.mode === "ffa" ? btn("addPlayer", "+ Jugador") : ""}</div><p class="muted">${setup.mode === "team" ? "Turnos alternos: Azul, Rojo, Azul, Rojo. Reserva y puntos por equipo." : "Desde 2 personas, sin límite fijo de jugadores. Cada cual por su cuenta."}</p><div class="stack">${setup.names.map((n, i) => `<div class="panel" style="padding:10px"><div class="row between"><b>${setup.mode === "team" ? (i % 2 ? "🔴 Rojo" : "🔵 Azul") : "Jugador " + (i + 1)}</b>${setup.mode === "ffa" && setup.names.length > 2 ? btn("removePlayer", "✕", false, "small", 'data-i="' + i + '"') : ""}</div><div class="setup-line"><div><label>Nombre</label><input maxlength="35" data-name="${i}" value="${esc(n)}"></div><div><label>Personaje</label><select data-char="${i}">${CH.map((c) => `<option value="${c.id}" ${setup.chars[i] === c.id ? "selected" : ""}>${c.e} ${c.n}</option>`).join("")}</select></div></div><small>${esc(CH.find((c) => c.id === setup.chars[i])?.d || "")}</small></div>`).join("")}</div>${btn("start", "Empezar a resolver", false, "primary wide")}${old ? btn("resume", "Continuar partida guardada", false, "wide") : ""}</section><section class="panel stack"><h3>Cómo se juega</h3>${rules()}</section><p class="muted">Juego de ficción y sátira cotidiana. No usa dinero real ni requiere internet.</p></div>`;
  }
  function rules() {
    return `<p><b>Objetivo:</b> consigue la meta de ⭐ cumpliendo misiones públicas y secretas. Al alcanzar la meta, se termina la ronda; si hay empate, se comparte la victoria.</p><p><b>Turno:</b> cobras negocios, robas 2 cartas y tienes 3 acciones. Jugar, reunir recursos, completar misiones, apostar, inventar y cerrar tratos cuesta 1 acción. Las habilidades indicadas como gratis, las reacciones y devolver favores no cuestan acciones.</p><p><b>Cartas:</b> los recursos se acumulan, los negocios (máximo 2) generan ingresos, y los ataques directos permiten una reacción del objetivo o su compañero. Los efectos globales no son ataques directos. Descarta hasta 7 cartas al finalizar.</p><p><b>Combos:</b> recompensas automáticas, una vez por combo y turno. Misiones secretas: una por jugador, +2 ⭐ al reclamarla cuando se cumple.</p><p><b>Equipos:</b> recursos y puntuación compartidos, cartas y negocios individuales. No se puede atacar al compañero. Los eventos se aplican a cada reserva una sola vez (los robos de cartas son individuales).</p><p><b>Privacidad:</b> ${server ? "Cada persona juega desde su propio dispositivo. Comparte el enlace solo con tus invitados." : "Pasa el teléfono en cada cambio. La partida se guarda en este navegador."}</p>`;
  }
  function gateView() {
    let to = S.gateTo,
      who =
        to === "reaction"
          ? S.pending.reactor
          : to === "trade" || to === "favor"
            ? S.pending.target
            : S.active;
    return `<div class="gate"><section class="panel stack"><span class="eyebrow">Ronda ${S.round} · pantalla privada</span><div class="bigemoji">📱</div><h2>Pásale el teléfono a</h2><h1 style="font-size:40px;overflow-wrap:anywhere">${esc(playerName(who))}</h1><p>${to === "reaction" ? "Tienes una reacción pendiente." : to === "trade" ? "Tienes una propuesta de negocio." : to === "favor" ? "Te ofrecen un favor." : "Es tu turno. Que nadie mire tus cartas."}</p>${btn("openGate", "Ya tengo el teléfono", false, "primary wide")}<small>La mano anterior está oculta.</small></section></div>`;
  }
  function reactionView() {
    const a = S.pending,
      p = P(a.reactor),
      valid = p.hand
        .map((id, i) => ({ c: C[id], i }))
        .filter((x) => matches(x.c, a.attack, a.allyStage));
    return `<div class="stack">${hero()}<section class="panel stack"><span class="eyebrow">Reacción privada · ${esc(p.name)}</span><h2>${esc(a.attack.n)}</h2><p>${esc(playerName(a.attacker))} ataca a ${esc(playerName(a.target))}. ${esc(a.attack.d)}</p>${a.allyStage ? '<p class="notice">Tu compañero no se defendió. Puedes cubrirlo.</p>' : ""}<div class="cards">${valid.map(({ c, i }) => cardUI(c, { act: "react", label: "Usar defensa", extra: `data-i="${i}"` })).join("")}</div>${!valid.length ? '<p class="muted">No tienes una defensa compatible.</p>' : ""}${btn("passReaction", "No usar defensa", false, "wide")}</section></div>`;
  }
  function pendingView() {
    const a = S.pending,
      isTrade = a.kind === "trade",
      p = P(a.target);
    return `<div class="stack">${hero()}<section class="panel stack"><span class="eyebrow">${esc(p.name)} · propuesta privada</span><h2>${isTrade ? "🤝 Negocio" : "🙏 Favor"}</h2><p>${esc(playerName(a.from))} ${isTrade ? "te ofrece un trato." : "quiere prestarte recursos."}</p>${
      isTrade
        ? `<div class="panel"><small>Recibes</small><h3>${esc(offerText(a, "o"))}</h3><small>Entregas</small><h3>${esc(offerText(a, "r"))}</h3></div>${
            a.r[0] === "c"
              ? p.hand.length
                ? `<label>Elige qué carta entregas</label>${select(
                    "tradeCard",
                    p.hand.map((id, i) => [i, C[id].n]),
                  )}`
                : "<p>No tienes cartas para entregar.</p>"
              : ""
          }`
        : `<p class="notice">Recibes ${a.n} ${E[a.r]} ${R[a.r]}. Puedes devolverlo después y ambos ganáis +1 contacto.</p>`
    }${btn(isTrade ? "acceptTrade" : "acceptFavor", "Aceptar", isTrade && a.r[0] === "c" && !p.hand.length, "primary wide")}${btn(isTrade ? "rejectTrade" : "rejectFavor", "Rechazar", false, "wide")}</section></div>`;
  }
  function activeView() {
    const p = A(),
      s = g(),
      char = ch(p),
      e = event(),
      can = S.actions > 0;
    const tabs = [
      ["hand", "🃏 Mano"],
      ["missions", "🎯 Misiones"],
      ["actions", "🎲 Acciones"],
      ["table", "📋 Mesa"],
    ];
    let content = "";
    if (tab === "hand") {
      content = `<section class="panel stack"><div class="row between"><h2>Tu mano <span class="pill">${p.hand.length}</span></h2><small>Máx. 7 al finalizar</small></div>${p.hand.length > 7 ? '<div class="notice">Puedes jugar cartas o descartar hasta quedarte con siete.</div>' : ""}<div class="cards">${p.hand
        .map((id, i) => {
          const c = C[id];
          let label = c.match
              ? "Reacción"
              : c.t === "business"
                ? "Construir"
                : "Jugar",
            extra =
              c.t === "business" || c.cost
                ? `<div class="cost">Coste: ${fmt(playCost(c))}</div>`
                : "";
          return (
            cardUI(
              c,
              { act: "play", label, extra: `data-i="${i}"` },
              !validPlay(c),
              extra,
            ) + ""
          );
        })
        .join(
          "",
        )}</div>${!p.hand.length ? "<p>No tienes cartas. Puedes conseguir recursos o inventar.</p>" : ""}${p.hand.length ? btn("discardMenu", "Descartar cartas", false, "wide") : ""}</section>`;
    } else if (tab === "missions") {
      const sec = secret(p),
        ready = sec.check(p, s);
      content = `<section class="panel stack"><h2>Misiones públicas</h2>${p.live.missionBlock ? '<div class="notice">No puedes completar misiones públicas este turno.</div>' : ""}<div class="cards">${S.missions
        .map((id) => {
          const m = mission(id),
            v = missionCost(m);
          return cardUI(
            { ...m, t: "mission", d: "Coste: " + fmt(v) },
            { act: "mission", label: "Completar", extra: `data-id="${id}"` },
            !can || !!p.live.missionBlock || !affordable(s, v),
            `<b class="gold">+${m.p} ⭐</b>`,
          );
        })
        .join(
          "",
        )}</div></section><section class="panel stack"><span class="eyebrow">🔒 Solo tú puedes verla</span><h2>${esc(sec.n)}</h2><p>${esc(sec.d)}</p><p class="${ready ? "ok" : "muted"}">${p.secretDone ? "Completada" : ready ? "¡Objetivo cumplido!" : "Todavía en progreso"} · +2 ⭐</p>${btn("secret", "Reclamar misión secreta", !can || !ready || p.secretDone, "primary wide")}</section>`;
    } else if (tab === "actions") {
      content = `<section class="panel stack"><h2>Resuelve a tu manera</h2><div class="split">${btn("gather", "📦 Conseguir recurso", !can)}${btn("invent", "🎲 Intentar inventar", !can || p.turn.invent)}${btn("bet", "🎲 Apostar recursos", !can || p.turn.bet)}${btn("trade", "🤝 Negociar", !can)}${btn("favor", "🙏 Hacer un favor", !can)}</div><small>Una acción por intento o trato aceptado. Invento y apuesta: una vez por turno.</small><div class="panel stack"><h3>${char.e} ${esc(char.n)}</h3><p>${esc(char.d)}</p>${["inventor", "luchador", "chismoso"].includes(p.char) ? btn("ability", "Usar habilidad", p.turn.ability, "primary") : ""}</div><h3>Combos del turno</h3>${COM.map((c) => `<div class="combo ${p.turn.combos.includes(c.id) ? "done" : ""}"><b>${esc(c.n)}</b><p class="muted">${esc(c.d)}</p><p class="ok">${esc(c.reward)} ${p.turn.combos.includes(c.id) ? " ✓" : ""}</p></div>`).join("")}</section>`;
    } else {
      content = `<section class="panel stack"><h2>Negocios activos</h2>${S.players.map((q) => `<div class="player"><b>${esc(q.name)}</b><p class="muted">${q.business.length ? q.business.map((b) => `${C[b.id].e} ${esc(C[b.id].n)}${b.suspended ? " (suspendido)" : ""}`).join(" · ") : "Sin negocios"}</p></div>`).join("")}<h2>Favores pendientes</h2>${
        S.favors
          .filter((f) => !f.done)
          .map(
            (f) =>
              `<div class="player"><p>${esc(playerName(f.to))} debe ${f.n} ${E[f.r]} a ${esc(playerName(f.from))}.</p>${f.to === S.active ? btn("repay", "Devolver favor", !affordable(s, vec(f.r, f.n)), "small", 'data-i="' + f.id + '"') : ""}</div>`,
          )
          .join("") || '<p class="muted">No hay deudas pendientes.</p>'
      }<h2>Historial público</h2>${S.log
        .slice(0, 40)
        .map((t) => `<div class="log">${esc(t)}</div>`)
        .join(
          "",
        )}<details><summary>Reglamento</summary><div class="stack" style="padding-top:10px">${rules()}</div></details>${btn("quit", "Volver al menú", false, "wide")}</section>`;
    }
    return `<div class="stack"><div class="row between"><div><span class="eyebrow">🇨🇺 RESUELVE · Ronda ${S.round}</span><h2>${char.e} ${esc(p.name)}</h2></div><div class="row"><span class="pill">🃏 ${S.deck.length}</span>${btn("audio", audioOn ? "🔊" : "🔇", false, "small", 'aria-label="Activar o silenciar sonido"')}${btn("lock", "🔒", false, "small", 'aria-label="Ocultar mano"')}</div></div>${roster()}<div class="event"><small>EVENTO NACIONAL</small><h3>${e.e} ${esc(e.n)}</h3><p>${esc(e.d)}</p></div><section class="panel stack"><div class="row between"><b>${S.mode === "team" ? esc(s.name) + " · reserva" : "Tu reserva"}</b><b class="gold">${S.actions} acciones</b></div>${resources(s)}${p.live.offline || p.live.missionBlock ? '<small class="bad">Bloqueos activos: ' + [p.live.offline ? "internet" : null, p.live.missionBlock ? "misiones" : null].filter(Boolean).join(" · ") + "</small>" : ""}${p.turn.discount || p.turn.bizDiscount || p.turn.freeBiz ? `<small class="ok">Bonos: ${p.turn.discount ? "misión −" + p.turn.discount + " " : ""}${p.turn.bizDiscount ? "negocio −" + p.turn.bizDiscount + " dinero " : ""}${p.turn.freeBiz ? "negocio gratis" : ""}</small>` : ""}</section>${!saveOK ? '<p class="notice">El navegador no permite guardar localmente. No cierres la página.</p>' : ""}<nav class="tabs">${tabs.map(([k, n]) => btn("tab", n, false, tab === k ? "active" : "", `data-value="${k}"`)).join("")}</nav>${content}<div class="footer">${btn("finish", p.hand.length > 7 ? "Terminar · descarta primero" : "Terminar turno →", false, "primary wide")}</div></div>`;
  }
  function endView() {
    return `<div class="stack">${hero()}<section class="panel stack" style="text-align:center"><div class="bigemoji">🏆</div><h2>${S.winners.length > 1 ? "¡Empate!" : "¡Tenemos ganador!"}</h2><h1 style="font-size:42px">${S.winners.map((i) => esc(groupName(i))).join(" y ")}</h1><p>${S.groups[S.winners[0]].score} ⭐ · ${S.round} rondas</p>${roster()}${btn("quit", "Volver al menú", false, "primary wide")}</section></div>`;
  }
  function render() {
    closeModal();
    $("app").innerHTML = !S
      ? setupView()
      : S.phase === "gate"
        ? gateView()
        : S.phase === "reaction"
          ? reactionView()
          : S.phase === "trade" || S.phase === "favor"
            ? pendingView()
            : S.phase === "end"
              ? endView()
              : activeView();
  }
  function syncSetup() {
    if ($("goal")) setup.goal = Number($("goal").value) || 10;
    document
      .querySelectorAll("[data-name]")
      .forEach((x) => (setup.names[+x.dataset.name] = x.value));
    document
      .querySelectorAll("[data-char]")
      .forEach((x) => (setup.chars[+x.dataset.char] = x.value));
  }
  $("app").addEventListener("change", (e) => {
    if (!S && e.target.matches("[data-char]")) {
      syncSetup();
      render();
    }
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b || b.disabled) return;
    const a = b.dataset.act,
      i = Number(b.dataset.i);
    if (a === "audio") {
      audioOn = !audioOn;
      sound();
      render();
      return;
    }
    sound();
    if (a === "close") {
      closeModal();
      return;
    }
    if (a === "confirm") {
      const fn = modalFn;
      if (fn) fn();
      return;
    }
    if (!S) {
      syncSetup();
      switch (a) {
        case "mode":
          setup.mode = b.dataset.value;
          setup.goal = setup.mode === "team" ? 16 : 10;
          if (setup.mode === "team") {
            setup.names = Array.from(
              { length: 4 },
              (_, i) => setup.names[i] || "Jugador " + (i + 1),
            );
            setup.chars = Array.from(
              { length: 4 },
              (_, i) => setup.chars[i] || CH[i].id,
            );
          }
          render();
          break;
        case "addPlayer": {
          let k = setup.names.length + 1;
          while (setup.names.includes("Jugador " + k)) k++;
          setup.names.push("Jugador " + k);
          setup.chars.push(CH[(k - 1) % CH.length].id);
          render();
          break;
        }
        case "removePlayer":
          setup.names.splice(i, 1);
          setup.chars.splice(i, 1);
          render();
          break;
        case "start":
          if (saved()) {
            dialog(
              "Nueva partida",
              "<p>Esto reemplazará la partida guardada.</p>",
              () => {
                closeModal();
                start();
              },
              "Empezar",
            );
          } else start();
          break;
        case "resume":
          S = saved();
          if (S) {
            if (S.phase !== "gate" && S.phase !== "end") {
              S.gateTo = S.phase;
              S.phase = "gate";
            }
            tab = "hand";
            save();
            render();
          }
          break;
      }
      return;
    }
    switch (a) {
      case "openGate":
        openGate();
        break;
      case "lock":
        gate("turn");
        break;
      case "tab":
        tab = b.dataset.value;
        render();
        break;
      case "play":
        play(i);
        break;
      case "finish":
        finish();
        break;
      case "mission":
        complete(b.dataset.id);
        break;
      case "secret":
        claimSecret();
        break;
      case "gather":
        gather();
        break;
      case "invent":
        invent();
        break;
      case "bet":
        bet();
        break;
      case "ability":
        ability();
        break;
      case "trade":
        trade();
        break;
      case "favor":
        favor();
        break;
      case "repay":
        repay(i);
        break;
      case "react":
        resolveAttack(i);
        break;
      case "passReaction":
        resolveAttack(null);
        break;
      case "acceptTrade":
        tradeResolve(true);
        break;
      case "rejectTrade":
        tradeResolve(false);
        break;
      case "acceptFavor":
        favorResolve(true);
        break;
      case "rejectFavor":
        favorResolve(false);
        break;
      case "discardMenu":
        if (A().hand.length)
          dialog(
            "Descartar carta",
            "<p>Descartar no cuesta acciones, pero no puedes recuperarla.</p>" +
              select(
                "discard",
                A().hand.map((id, j) => [j, C[id].n]),
              ),
            () => {
              const j = val("discard");
              closeModal();
              discard(S.active, j);
              changed(`${A().name} descarta una carta.`);
            },
            "Descartar",
          );
        break;
      case "quit":
        dialog(
          "Volver al menú",
          "<p>La partida queda guardada en este navegador.</p>",
          () => {
            save();
            S = null;
            closeModal();
            render();
          },
          "Volver",
        );
        break;
    }
  });

  if (!server) return render();
  return {
    cards: C,
    characters: CH,
    rules: rules(),
    roster,
    esc,
    get state() {
      return S;
    },
    init(options) {
      setup = options;
      start();
    },
    load(state, section) {
      S = state;
      tab = section;
    },
    show() {
      if (S.phase === "gate") openGate();
      else render();
    },
    get section() {
      return tab;
    },
  };
}
if (typeof module !== "undefined") module.exports = game;
