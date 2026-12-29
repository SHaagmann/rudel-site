const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
let english = false,
  mode = 0,
  index = 0,
  flipped = false;
const t = (de, en) => (english ? en : de);
const roles = [
  [
    "Dorfbewohner",
    "Villager",
    "Achte auf Widersprüche im Gespräch und stimme gegen die Wölfe.",
    "Listen for contradictions and vote out the wolves.",
  ],
  [
    "Werwolf",
    "Werewolf",
    "Wähle nachts mit dem Rudel ein Opfer. Am Tag musst du das Dorf von deiner Unschuld überzeugen.",
    "Choose a victim with the pack at night. By day, convince the village you’re innocent.",
  ],
  [
    "Seher",
    "Seer",
    "Prüfe jede Nacht eine Person. Nur du erfährst, ob sie zum Rudel gehört.",
    "Check one person each night. Only you learn whether they belong to the pack.",
  ],
  [
    "Hexe",
    "Witch",
    "Du hast einen Heiltrank und einen Gifttrank. Setze pro Nacht höchstens einen davon ein.",
    "You have one healing potion and one poison. Use at most one per night.",
  ],
  [
    "Jäger",
    "Hunter",
    "Wenn du ausscheidest, kannst du eine weitere Person mitnehmen.",
    "When you are eliminated, you can take one other person with you.",
  ],
  [
    "Beschützer",
    "Guardian",
    "Schütze jede Nacht eine Person vor dem Rudel. Du darfst dich selbst wählen.",
    "Protect one person each night from the pack. You can choose yourself.",
  ],
  [
    "Amor",
    "Cupid",
    "Verbinde in der ersten Nacht zwei Herzen. Scheidet eine Person aus, folgt ihr die andere.",
    "Link two hearts on the first night. If one is eliminated, the other follows.",
  ],
  [
    "Alpha-Werwolf",
    "Alpha wolf",
    "Verwandle einmal einen gewöhnlichen Dorfbewohner, wenn das Rudel dein Ziel wählt.",
    "Once per game, turn a regular villager into a wolf if the pack chooses your target.",
  ],
  [
    "Narr",
    "Jester",
    "Bring das Dorf dazu, dich hinauszuwählen. Dann gewinnst du allein.",
    "Get the village to vote you out and you win alone.",
  ],
  [
    "Rabe",
    "Raven",
    "Markiere nachts eine andere Person. Bei der nächsten regulären Wahl zählt eine zusätzliche Stimme gegen sie.",
    "Mark someone at night. They receive an extra vote against them at the next regular vote.",
  ],
  [
    "Medium",
    "Medium",
    "Befrage nachts den Geist einer ausgeschiedenen Person. Du erfährst ihre genaue Rolle.",
    "Consult an eliminated player’s spirit at night to learn their exact role.",
  ],
  [
    "Ritter",
    "Knight",
    "Deine Rüstung fängt den ersten ungeschützten Rudelangriff ab. Gegen Gift schützt sie nicht.",
    "Your armour absorbs the first unprotected pack attack. It cannot stop poison.",
  ],
];
const order = [1, 3, 4, 0, 5, 6, 7, 8, 9, 10, 11, 2];
const name = (i) => roles[i][+english],
  description = (i) => roles[i][2 + Number(english)];
const faction = (i) =>
  [1, 7].includes(i)
    ? t("Rudel", "Pack")
    : i === 8
      ? t("Einzelgänger", "Solo")
      : t("Dorf", "Village");
const svg = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
function art(i, avatar = false) {
  const cols = avatar ? 4 : 3,
    row = i >= 9 && !avatar ? 0 : Math.floor(i / cols);
  return (
    '<span class="art ' +
    (avatar ? "animal" : i >= 9 ? "legend" : "") +
    '" style="background-position:' +
    ((i % cols) * 100) / (cols - 1) +
    "% " +
    (row * 100) / (cols - 1) +
    '%"></span>'
  );
}
const stage = $("#stage");
function card(position) {
  const i = order[(index + position + 12) % 12],
    back = !position && flipped;
  return (
    '<button class="card c' +
    (position + 1) +
    (back ? " flipped" : "") +
    '" data-move="' +
    position +
    '" aria-label="' +
    name(i) +
    '"><span class="rim"></span><span class="star">✦</span>' +
    (back
      ? '<span class="back">' +
        svg("wolf") +
        "<b>" +
        name(i) +
        "</b>" +
        description(i) +
        "</span>"
      : art(i) +
        '<span class="caption"><small>✧ &nbsp; ' +
        faction(i) +
        " &nbsp; ✧</small><b>" +
        name(i) +
        "</b><span>◆</span></span>") +
    "</button>"
  );
}
function cards() {
  return (
    '<div class="fan">' +
    card(-1) +
    card(1) +
    card(0) +
    '</div><div class="pager"><button data-move="-1" aria-label="' +
    t("Vorherige Karte", "Previous card") +
    '">' +
    svg("arrow") +
    "</button><b>" +
    String(index + 1).padStart(2, "0") +
    ' <span>/ 12</span></b><button data-move="1" aria-label="' +
    t("Nächste Karte", "Next card") +
    '">' +
    svg("arrow") +
    '</button></div><div class="hint">' +
    t("Karte antippen, um sie umzudrehen", "Tap the card to flip it") +
    "</div>"
  );
}
function showRoles() {
  const detail = order[index];
  $("#roleList").innerHTML = roles
    .map(
      (_, i) =>
        '<button data-role="' +
        i +
        '" aria-pressed="' +
        (detail === i) +
        '" title="' +
        name(i) +
        '" aria-label="' +
        name(i) +
        '">' +
        art(i) +
        '<span class="roleName">' +
        name(i) +
        "</span>" +
        "</button>",
    )
    .join("");
  $("#roleDetail").innerHTML =
    '<div><div class="overline">' +
    t("Fraktion · ", "Faction · ") +
    faction(detail) +
    "</div><h2>" +
    name(detail) +
    "</h2><p>" +
    description(detail) +
    "</p></div>";
}
$("#roleList").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  index = order.indexOf(Number(b.dataset.role));
  flipped = false;
  render();
  $("#roleList button[aria-pressed=true]").focus({ preventScroll: true });
  if ($("#roleDetail").getBoundingClientRect().top < 0) {
    $("#roleDetail").scrollIntoView({ block: "start" });
  }
};
const people = ["Mila", "Finn", "Lina", "Tom"];
let wolf = 0,
  checked = null,
  vote = null,
  day = false,
  phase = 0,
  revealed = false,
  victim = null;
function reset() {
  wolf = Math.floor(Math.random() * 3);
  checked = vote = victim = null;
  day = revealed = false;
  phase = 0;
}
function action(key, text) {
  return (
    '<button class="primary" data-action="' +
    key +
    '">' +
    text +
    svg("arrow") +
    "</button>"
  );
}
function choices(ids) {
  return (
    '<div class="options">' +
    ids
      .map(
        (i) =>
          '<button data-person="' +
          i +
          '">' +
          art(i, true) +
          [...people, "Nora"][i] +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function panel(tag, title, body, controls) {
  const restart = controls.includes('data-action="reset"')
    ? ""
    : '<button class="restart" data-action="reset">↺ &nbsp;' +
      t("Neu starten", "Restart") +
      "</button>";
  return (
    '<div class="sim"><div class="overline">' +
    tag +
    "</div><h3>" +
    title +
    "</h3><p>" +
    body +
    "</p>" +
    controls +
    "</div>" +
    restart
  );
}
function play() {
  const night = t("Nacht 1 · Seher", "Night 1 · Seer");
  if (checked === null)
    return panel(
      night,
      t("Wen prüfst du?", "Who do you check?"),
      t(
        "Du bist der Seher. Unter diesen vier Personen versteckt sich ein Werwolf.",
        "You’re the seer. One of these four people is a werewolf.",
      ),
      choices([0, 1, 2, 3]),
    );
  if (!day)
    return panel(
      night,
      people[checked] +
        (checked === wolf
          ? t(" ist ein Wolf!", " is a wolf!")
          : t(" gehört zum Dorf.", " is a villager.")),
      t(
        "Nur du kennst das Ergebnis. Überlege, was du dem Dorf erzählen willst.",
        "Only you know the result. Decide what to tell the village.",
      ),
      action("day", t("Dorf wecken", "Wake the village")),
    );
  if (vote === null)
    return panel(
      t("Tag 1 · Abstimmung", "Day 1 · Vote"),
      t("Wem misstraust du?", "Who’s lying?"),
      t("Tom ist ausgeschieden. ", "Tom was eliminated. ") +
        people[wolf] +
        t(
          " behauptet, selbst der Seher zu sein. Die anderen folgen deiner Stimme.",
          " claims to be the seer. The others will follow your vote.",
        ),
      choices([0, 1, 2]),
    );
  return panel(
    t("Auflösung", "Verdict"),
    vote === wolf
      ? t("Das Dorf gewinnt!", "The village wins!")
      : t("Der Wolf entkommt.", "The wolf escapes."),
    people[wolf] +
      t(" war der Werwolf. ", " was the werewolf. ") +
      (vote === wolf
        ? t(
            "Dein Verdacht hat das Dorf gerettet.",
            "Your suspicions saved the village.",
          )
        : t(
            "Das Dorf hat die falsche Person gewählt. In einer echten Runde würde nun die nächste Nacht beginnen.",
            "The village chose the wrong person. In a full game, another night would begin.",
          )),
    action("reset", t("Erneut spielen", "Play again")),
  );
}
function host() {
  const labels = [
    t("Karten verteilen", "Deal cards"),
    t("Das Rudel erwacht", "The pack wakes"),
    t("Morgengrauen", "Dawn"),
  ];
  const roster = [...people, "Nora"]
    .map(
      (p, i) =>
        "<div>" +
        art(i, true) +
        p +
        "<b>" +
        (revealed ? name(i === wolf ? 1 : i === 3 ? 2 : 0) : "•••") +
        "</b></div>",
    )
    .join("");
  const tag = t("Spielleitung · ", "Host · ") + (phase + 1) + " / 3";
  if (phase === 0)
    return panel(
      tag,
      labels[0],
      '<button class="toggle" data-action="reveal">' +
        (revealed
          ? t("Rollen verbergen", "Hide roles")
          : t("Rollen einblenden", "Show roles")) +
        "</button>",
      '<div class="roster">' +
        roster +
        "</div>" +
        action("next", t("Nächste Phase", "Next phase")),
    );
  if (phase === 1)
    return panel(
      tag,
      labels[1],
      people[wolf] +
        t(
          " ist der Wolf. Trage die Wahl des Rudels ein.",
          " is the wolf. Enter the pack’s choice.",
        ),
      choices([0, 1, 2, 3].filter((i) => i !== wolf).concat(4)),
    );
  return panel(
    tag,
    labels[2],
    t(
      "Lies dem Dorf vor, was geschehen ist.",
      "Read the result to the village.",
    ) +
      "<br><br>„" +
      [...people, "Nora"][victim] +
      t(" hat die Nacht nicht überlebt.“", " did not survive the night.”"),
    action("reset", t("Neu austeilen", "Deal again")),
  );
}
function sceneGuide() {
  const hostMode = mode === 2;
  const title = hostMode ? t("Die Spielleitung", "The host") : name(2);
  const guide = hostMode
    ? t(
        "Du kennst die Rollen und führst das Dorf durch die Nacht. Halte die Karten vor den anderen geheim und lies erst bei Tagesanbruch das Ergebnis vor.",
        "You know each role and lead the village through the night. Keep the cards hidden and read out the result only at dawn.",
      )
    : t(
        "Eine Person darfst du in dieser Nacht prüfen. Nur du erfährst, ob sie zum Rudel gehört. Am Morgen musst du das Dorf überzeugen.",
        "You can investigate one person tonight. Only you will know whether they belong to the pack. Come morning, you’ll need to convince the village.",
      );
  return (
    art(hostMode ? 9 : 2) +
    '<div class="overline">' +
    t("Deine Rolle", "Your role") +
    "</div><h2>" +
    title +
    "</h2><p>" +
    guide +
    "</p>"
  );
}
function render() {
  all(".tabs button").forEach((b, i) =>
    b.setAttribute("aria-pressed", i === mode),
  );
  stage.innerHTML = [cards, play, host][mode]();
  $(".explorer").hidden = mode !== 0;
  $("#sceneGuide").hidden = mode === 0;
  if (mode) $("#sceneGuide").innerHTML = sceneGuide();
  else showRoles();
}
function switchMode(i) {
  if (mode !== i) reset();
  mode = i;
  render();
}
all(".tabs button").forEach((b, i) => (b.onclick = () => switchMode(i)));
all('a[href="#rollen"]').forEach((a) =>
  a.addEventListener("click", () => switchMode(0)),
);
$("#start").onclick = () => {
  reset();
  switchMode(1);
  $("#demo").scrollIntoView({ block: "start" });
  $(".tabs button:nth-child(2)").focus({ preventScroll: true });
};
function moveCard(delta) {
  flipped = false;
  index = (index + delta + order.length) % order.length;
}
let touch;
stage.addEventListener(
  "touchstart",
  (e) => {
    touch =
      e.target.closest(".fan") && e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true },
);
stage.addEventListener("touchend", (e) => {
  if (!touch || mode) return;
  const end = e.changedTouches[0],
    dx = end.clientX - touch.clientX,
    dy = end.clientY - touch.clientY;
  touch = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    if (e.cancelable) e.preventDefault();
    moveCard(dx > 0 ? -1 : 1);
    render();
  }
});
stage.addEventListener("keydown", (e) => {
  if (mode || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  moveCard(e.key === "ArrowLeft" ? -1 : 1);
  render();
  $(".card.c1").focus({ preventScroll: true });
});
stage.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { move, action, person } = b.dataset;
  if (move !== undefined) {
    if (move === "0") flipped = !flipped;
    else moveCard(Number(move));
  }
  if (person !== undefined) {
    if (mode === 2) {
      victim = +person;
      phase = 2;
    } else if (day) vote = +person;
    else checked = +person;
  }
  if (action === "day") day = true;
  if (action === "reset") reset();
  if (action === "reveal") revealed = !revealed;
  if (action === "next") phase++;
  render();
  if (e.detail === 0) {
    const focus =
      move !== undefined
        ? stage.querySelector(
            (b.closest(".pager") ? ".pager " : "") +
              '[data-move="' +
              move +
              '"]',
          )
        : stage.querySelector("button");
    focus?.focus({ preventScroll: true });
  }
};
const audio = $("#sample"),
  listen = $("#listen");
function soundLabel() {
  listen.querySelector("span").textContent = audio.paused
    ? t("Spielleitung anhören", "Preview narration (German)")
    : t("Wiedergabe stoppen", "Stop preview");
  listen.classList.toggle("playing", !audio.paused);
}
audio.onplay = audio.onpause = soundLabel;
listen.onclick = async () => {
  if (!audio.paused) {
    audio.pause();
    audio.currentTime = 0;
    return;
  }
  try {
    await audio.play();
  } catch {
    listen.querySelector("span").textContent = t(
      "Ton erneut versuchen",
      "Retry audio",
    );
  }
};
all("[data-en]").forEach((el) => (el.dataset.de = el.textContent));
all(".langs button").forEach(
  (b) =>
    (b.onclick = () => {
      english = b.lang === "en";
      document.documentElement.lang = b.lang;
      document.title = t(
        "RUDEL · Werwolf für euren Spieleabend",
        "RUDEL · Werewolf for game night",
      );
      $(".down").setAttribute("aria-label", t("Rollenkarten", "Role cards"));
      all("[data-en]").forEach((el) => (el.textContent = el.dataset[b.lang]));
      all(".langs button").forEach((btn) =>
        btn.setAttribute("aria-pressed", btn === b),
      );
      render();
      soundLabel();
    }),
);
reset();
render();
