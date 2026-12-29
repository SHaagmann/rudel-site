// Browser table. Only fixed labels, translated strings and the predefined names
// from BotMatch are used to build markup. No user text or network inputs.
const solo = (() => {
  const root = document.getElementById("board");
  let match,
    choice = "random",
    selected = [],
    ability,
    subject,
    confirmReset = false;
  const roleIndex = (r) => BotMatch.roles.indexOf(r);
  const roleName = (r) => name(roleIndex(r));
  const person = (id) => match.game.players[id].name;
  const list = (ids) => ids.map(person).join(" & ");
  const who = (id) => (id === "0" ? t("Du", "You") : person(id));
  const btn = (cmd, label, style = "primary", attrs = "") =>
    `<button class="${style}" data-cmd="${cmd}" ${attrs}>${label}</button>`;
  const title = (label) => `<h3 tabindex="-1">${label}</h3>`;
  const portrait = (r) =>
    `<div class="seal">${r === "random" ? svg("wolf") : art(roleIndex(r))}</div>`;
  function lobby() {
    const random = choice === "random";
    return `<div class="table setup">
   <div class="invitation">
   ${portrait(choice)}
   <div class="kicker">${t("Du · 8 Bots · 2 Wölfe", "You · 8 bots · 2 wolves")}</div>
   ${title(random ? t("Ruf der Nacht", "Call of the night") : roleName(choice))}
   <p>${random ? t("Zieh eine Karte oder wähle deine Rolle. Tagsüber verhandelst du mit dem Dorf, nachts jagt das Rudel.", "Draw a card or pick your role. Debate with the village by day. At night, the pack hunts.") : description(roleIndex(choice))}</p>
   ${btn("deal", t("Runde starten", "Start game") + svg("arrow"))}
   </div>
   <div class="picker"><div class="pickerHead"><strong>${t("Deine Rolle", "Your role")}</strong>
    <button data-pick="random" aria-pressed="${random}">✦ &nbsp;${t("Zufällig", "Random")}</button></div>
    <div class="roleGrid">${BotMatch.roles.map((r, i) => `<button aria-pressed="${choice === r}" data-pick="${r}">${art(i)}${name(i)}</button>`).join("")}</div>
   </div></div>`;
  }
  function actionName(kind) {
    return {
      pair: t("Verbinden", "Link hearts"),
      bite: t("Angreifen", "Attack"),
      convert: t("Verwandeln", "Turn"),
      heal: t("Heilen", "Heal"),
      poison: t("Vergiften", "Poison"),
      mark: t("Markieren", "Mark"),
      protect: t("Beschützen", "Protect"),
      inspect: t("Prüfen", "Inspect"),
      consult: t("Befragen", "Consult"),
      shoot: t("Schießen", "Shoot"),
      vote: t("Abstimmen", "Vote"),
    }[kind];
  }
  function report(entry) {
    const { type, target, ids, hit, role, votes, bonus, id } = entry;
    const n = target && person(target);
    switch (type) {
      case "inspect":
        return (
          n +
          (hit
            ? t(" gehört zum Rudel!", " is in the pack!")
            : t(" gehört nicht zum Rudel.", " is not in the pack."))
        );
      case "consult":
        return n + " · " + roleName(role);
      case "pair":
        return t("Verliebt · ", "Lovers · ") + list(ids);
      case "love":
        return (
          t("Dein Herz ist verbunden mit ", "Your heart is linked to ") +
          n +
          "."
        );
      case "armour":
        return t(
          "Deine Rüstung hat dich gerettet und ist zerbrochen.",
          "Your armour broke saving your life.",
        );
      case "turned":
        return t("Du gehörst jetzt zum Rudel.", "You’ve joined the pack.");
      case "shoot":
        return person(id) + t(" schießt auf ", " shoots ") + n + ".";
      case "dawn":
      case "verdict":
        return ids.length
          ? t("Ausgeschieden · ", "Eliminated · ") + list(ids)
          : t("Niemand scheidet aus.", "Nobody is eliminated.");
      case "vote":
      case "runoff":
        return (
          (type === "vote" ? t("Wahl", "Vote") : t("Stichwahl", "Runoff")) +
          " · " +
          (votes
            .map((v) => person(v.id) + " → " + person(v.target))
            .concat(bonus ? [t("Rabe", "Raven") + " → " + person(bonus)] : [])
            .join(", ") || t("Alle enthalten sich.", "All abstain."))
        );
      default:
        return actionName(type) + " · " + n;
    }
  }
  function journal() {
    if (!match.log.length) return "";
    return `<details class="journal"><summary>${t("Chronik & Hinweise", "History & clues")}</summary><ol>${match.log
      .slice()
      .reverse()
      .map(
        (e) =>
          `<li><b>${e.night} · ${e.private ? t("Geheim", "Secret") : ["vote", "runoff", "verdict"].includes(e.type) ? t("Tag", "Day") : t("Nacht", "Night")}</b> ${report(e)}</li>`,
      )
      .join("")}</ol></details>`;
  }
  function roster() {
    const over = match.phase === "end",
      allies = match.allies("0");
    return `<aside><div class="kicker">${over ? t("Alle Rollen", "All roles") : t("Im Dorf", "In the village")} · ${match.game.living.length}/9 ${t("am Leben", "alive")}</div>
    <div class="seats">${match.game.players
      .map((p) => {
        const known = over || p.id === "0" || allies.includes(p.id);
        return `<div class="seat ${p.alive ? "" : "fallen"}">${art(p.avatar, true)}
       <span>${p.name}${p.id === "0" ? t(" (du)", " (you)") : ""}${p.alive ? "" : " †"}</span>
       <small>${known ? roleName(p.role) : p.alive ? "" : t("Ausgeschieden", "Eliminated")}</small></div>`;
      })
      .join("")}</div>
    ${over ? "" : btn("reset", t("Partie beenden", "Quit game"), "quit")}</aside>`;
  }
  function statement({ kind, target, prior }) {
    const n = person(target);
    switch (kind) {
      case "vision":
        return t(
          `Ich bin Seher. ${n} ist ein Wolf!`,
          `I’m the seer. ${n} is a wolf!`,
        );
      case "trail":
        return t(
          `${n} hat gegen ${person(prior)} gestimmt. Jetzt ist ${person(prior)} tot.`,
          `${n} voted for ${person(prior)}. Now ${person(prior)} is dead.`,
        );
      case "doubt":
        return t(
          `Ich traue ${n} nicht. Wer noch?`,
          `I don’t trust ${n}. Anyone else?`,
        );
      case "why":
        return t(
          `Warum hast du gegen ${person(prior)} gestimmt, ${n}?`,
          `Why did you vote for ${person(prior)}, ${n}?`,
        );
      case "revenge":
        return t(
          `${n} wollte mich bei der letzten Wahl loswerden. Was steckt dahinter?`,
          `${n} tried to vote me out last time. Why?`,
        );
      case "alibi":
        return t(`Wer kann für ${n} bürgen?`, `Can anyone vouch for ${n}?`);
      case "point":
        return t(`Ich werde gegen ${n} stimmen.`, `I’m voting for ${n}.`);
      case "quiet":
        return t(`Verdächtig still hier, ${n} …`, `Awfully quiet, ${n} …`);
      case "accuse":
        return t(
          `${n} steckt mit dem Rudel unter einer Decke!`,
          `${n} is with the wolves!`,
        );
      case "defend":
        return t(
          `Lasst ${n} in Ruhe. Ich vertraue ${n}.`,
          `Leave ${n} alone. I trust ${n}.`,
        );
      case "agree":
        return t("Robin hat mich überzeugt.", "Robin has convinced me.");
      case "skeptic":
        return t(
          "Warum sollten wir dir glauben, Robin?",
          "Why should we believe you, Robin?",
        );
    }
  }
  function debate() {
    const speak = match.self.alive && !match.speech;
    return (
      title(t("Der Dorfrat", "Village council")) +
      `<p>${t("Wer sich als Seher ausgibt, riskiert einen Angriff. Auch Wölfe können bluffen.", "Claiming to be the seer makes you a target. Wolves can bluff, too.")}</p>
   <div class="voices">${match.chat.map((c) => `<div>${art(match.game.players[c.id].avatar, true)}<span><b>${who(c.id)}</b> ${statement(c)}</span></div>`).join("")}</div>
   ${
     speak
       ? `<div class="say">
    <select aria-label="${t("Über wen sprichst du?", "Who are you speaking about?")}">${match.game.living
      .filter((p) => p.id !== "0")
      .map(
        (p) =>
          `<option value="${p.id}" ${subject === p.id ? "selected" : ""}>${p.name}</option>`,
      )
      .join("")}</select>
   ${btn("accuse", t("Anklagen", "Accuse"), "minor")}${btn("defend", t("Verteidigen", "Defend"), "minor")}${btn("vision", t("Als Seher anklagen", "Accuse as seer"), "minor")}</div>`
       : ""
   }
   ${btn("next", t("Zur Abstimmung", "Go to vote") + svg("arrow"))}`
    );
  }
  function tally() {
    return `<p class="intel">${t("Stimmen", "Votes")} · ${match.tally.map(([id, n]) => person(id) + " " + n).join(" · ") || "0"}</p>`;
  }
  function choose() {
    const actions = match.options.filter((o) => o.kind !== "skip");
    const opt = actions.find((o) => o.kind === ability) || actions[0];
    const { kind, targets, count } = opt;
    const vote = kind === "vote",
      runoff = match.phase === "runoff";
    const question = {
      pair: t("Wen verbindest du?", "Which two hearts?"),
      inspect: t("Wen prüfst du?", "Who do you inspect?"),
      bite: t("Wen jagt das Rudel?", "Who will the pack hunt?"),
      convert: t("Wen willst du verwandeln?", "Who will you turn?"),
      mark: t("Wen markierst du?", "Who gets your mark?"),
      protect: t("Wen beschützt du?", "Who will you protect?"),
      consult: t("Wessen Geist rufst du?", "Whose spirit do you call?"),
      shoot: t("Dein letzter Schuss", "Your last shot"),
      heal: t("Der Heiltrank", "Healing potion"),
      poison: t("Der Gifttrank", "Poison"),
      vote: runoff
        ? t("Stichwahl", "Runoff")
        : t("Wer muss gehen?", "Who must leave?"),
    }[kind];
    const victim = actions.find((a) => a.kind === "heal")?.targets[0];
    const hint = vote
      ? runoff
        ? t(
            "Gleichstand. Nur die Führenden stehen zur Wahl.",
            "A tie. Only the leading candidates remain.",
          )
        : t(
            "Die meisten Stimmen entscheiden. Bei Gleichstand gibt es eine Stichwahl.",
            "The player with the most votes leaves. Ties go to a runoff.",
          )
      : victim
        ? person(victim) +
          t(
            " wurde angegriffen. Du kannst nur einen Trank nutzen.",
            " was attacked. You can only use one potion.",
          )
        : description(roleIndex(match.self.role));
    return (
      title(question) +
      `<p>${hint}</p>${runoff ? tally() : ""}
    ${actions.length > 1 ? `<div class="methods">${actions.map((a) => `<button class="minor" aria-pressed="${kind === a.kind}" data-method="${a.kind}">${actionName(a.kind)}</button>`).join("")}</div>` : ""}
    <div class="targets">${targets.map((id) => `<button data-target="${id}" aria-pressed="${selected.includes(id)}">${art(match.game.players[id].avatar, true)}${who(id)}</button>`).join("")}</div>
    <div class="decision">${btn("act", actionName(kind) + (count > 1 ? " · " + selected.length + "/2" : ""), "primary", selected.length !== count ? "disabled" : "")}
    ${btn("skip", vote ? t("Enthalten", "Abstain") : t("Passen", "Pass"), "minor")}</div>`
    );
  }
  function ending() {
    const game = match.game;
    const win = game.record(0).roster[0].won;
    const winner = {
      "Das Rudel": t("Das Rudel gewinnt", "The pack wins"),
      "Das Dorf": t("Das Dorf gewinnt", "The village wins"),
      "Der Narr": t("Der Narr gewinnt", "The jester wins"),
      Unentschieden: t("Unentschieden", "Draw"),
    }[game.winner];
    return (
      portrait(match.self.role) +
      title(winner) +
      `<p>${game.winner === "Unentschieden" ? t("Niemand hat überlebt.", "Nobody survived.") : win ? t("Du hast gewonnen!", "You won!") : t("Du hast verloren.", "You lost.")}${game.mvp ? " · MVP " + game.mvp : ""}</p>` +
      btn("reset", t("Neue Runde", "Play again"))
    );
  }
  function scene() {
    const { phase, self, game } = match;
    if (confirmReset)
      return (
        title(t("Partie beenden?", "Quit game?")) +
        `<p>${t("Dein Fortschritt geht verloren.", "Your progress will be lost.")}</p><div class="decision">${btn("cancel", t("Weiterspielen", "Keep playing"))}${btn("quit", t("Beenden", "Quit"), "minor")}</div>`
      );
    if (phase === "end") return ending();
    if (phase === "cards") {
      const goal = BotMatch.pack(self.role)
        ? t(
            "Dein Rudel gewinnt, sobald mindestens die Hälfte der Lebenden Wölfe sind.",
            "Your pack wins when wolves make up at least half the survivors.",
          )
        : self.role === "fool"
          ? ""
          : t(
              "Das Dorf gewinnt, sobald alle Wölfe ausgeschieden sind.",
              "The village wins when all wolves are out.",
            );
      return (
        portrait(self.role) +
        title(roleName(self.role)) +
        `<p>${description(roleIndex(self.role))} ${goal}</p>` +
        `<small>${t("Die Nacht läuft bis zu deiner nächsten Aktion automatisch.", "The night advances automatically until your next action.")}</small>` +
        btn("next", t("Nacht beginnen", "Begin night") + svg("arrow"))
      );
    }
    if (phase === "talk") return debate();
    if (match.options.length) return choose();
    if (phase === "runoff")
      return (
        title(t("Stichwahl", "Runoff")) +
        tally() +
        btn("next", t("Stichwahl ansehen", "Watch runoff"))
      );
    const dawn = phase === "dawn";
    const clues =
      dawn && !match.lastShot
        ? match.notes.filter((n) => n.night === game.night)
        : [];
    return (
      title(
        match.lastShot
          ? t("Der letzte Schuss", "The last shot")
          : dawn
            ? t("Morgengrauen", "Dawn")
            : t("Das Urteil", "The verdict"),
      ) +
      `<p>${report(match.log.at(-1))}</p>${!dawn && !match.lastShot ? tally() : ""}
    ${clues.map((n) => `<p class="intel">✦ ${report(n)}</p>`).join("")}${btn("next", t("Weiter", "Continue") + svg("arrow"))}`
    );
  }
  function table() {
    const { phase, self, game } = match;
    const spectator = !self.alive && !match.options.length && phase !== "end";
    const night = ["pair", "watch", "hunt", "potion"].includes(phase);
    const label =
      phase === "cards"
        ? t("Deine Karte", "Your card")
        : phase === "end"
          ? t("Auflösung", "Final reveal")
          : (night ? t("Nacht ", "Night ") : t("Tag ", "Day ")) + game.night;
    const allies = match.allies("0").filter((id) => game.players[id].alive);
    return `<div class="table" data-phase="${phase}">
    <div class="round">
      <div class="kicker">${label} · ${spectator ? t("Zuschauer", "Spectator") : phase === "cards" ? faction(roleIndex(self.role)) : roleName(self.role)}</div>
      ${allies.length && phase !== "end" ? `<small>${t("Mit dir im Rudel", "In your pack")} · ${list(allies)}</small>` : ""}
      ${scene()}
      ${spectator && !confirmReset ? `<div class="watching">${t("Du bist ausgeschieden.", "You’re out.")} ${btn("finish", t("Zur Auflösung", "Skip to result"), "quit")}</div>` : ""}
    </div>${roster()}</div>${journal()}`;
  }
  function draw() {
    const open = root.querySelector("details")?.open;
    root.innerHTML = match ? table() : lobby();
    if (open && root.querySelector("details"))
      root.querySelector("details").open = true;
  }
  root.onchange = (e) => {
    if (e.target.matches("select")) subject = e.target.value;
  };
  root.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const { cmd, target, pick, method } = button.dataset;
    const current =
      match?.options.find((o) => o.kind === ability) || match?.options[0];
    if (pick) choice = pick;
    else if (method) {
      ability = method;
      selected = [];
    } else if (target) {
      if (selected.includes(target))
        selected = selected.filter((id) => id !== target);
      else selected = [...selected, target].slice(-current.count);
    } else if (["accuse", "defend", "vision"].includes(cmd)) {
      match.speak(cmd, root.querySelector("select").value);
    } else if (cmd === "reset" && match.phase !== "end") confirmReset = true;
    else if (cmd === "cancel") confirmReset = false;
    else {
      if (cmd === "deal") match = new BotMatch(choice);
      else if (cmd === "quit" || cmd === "reset") {
        match = null;
        confirmReset = false;
      } else if (cmd === "finish") {
        // Never pass a pending last shot, even if the hunter is already out.
        for (
          let i = 0;
          i < 100 &&
          match.phase !== "end" &&
          !match.options.length &&
          !match.self.alive;
          i++
        )
          match.next();
      } else if (cmd === "skip") match.next({ kind: "skip", ids: [] });
      else
        match.next(current ? { kind: current.kind, ids: selected } : undefined);
      selected = [];
      ability = subject = undefined;
    }
    draw();
    const attr = pick ? "pick" : method ? "method" : target ? "target" : null;
    if (attr)
      root
        .querySelector(`[data-${attr}="${button.dataset[attr]}"]`)
        .focus({ preventScroll: true });
    else {
      root.querySelector("h3").focus({ preventScroll: true });
      const box = root.getBoundingClientRect();
      if (box.top < 0 || box.top > innerHeight * 0.25)
        root.scrollIntoView({ block: "start", behavior: "instant" });
    }
  };
  return { draw };
})();
