// The same rules as the desktop game. The controller advances only when
// the local player has no input or public result to see.
class BotMatch {
  static roles = [
    "villager",
    "wolf",
    "seer",
    "witch",
    "hunter",
    "guard",
    "cupid",
    "alpha",
    "fool",
    "raven",
    "medium",
    "knight",
  ];
  static pack = (role) => role === "wolf" || role === "alpha";
  constructor(choice = "random", random = Math.random) {
    this.random = random;
    this.game = new RudelEngine.Game(random);
    const game = this.game;
    Object.assign(game.rules, {
      director: true,
      open: true,
      runoff: true,
      reveal: false,
    });
    const role = choice === "random" ? this.pick(BotMatch.roles) : choice;
    const pool = [
      "wolf",
      "wolf",
      "seer",
      "witch",
      "hunter",
      "guard",
      "villager",
      "villager",
      "villager",
    ];
    if (!pool.includes(role)) pool[role === "alpha" ? 0 : 5] = role;
    pool.splice(pool.indexOf(role), 1);
    const cards = [];
    const names = [
      "Robin",
      "Mila",
      "Finn",
      "Lina",
      "Tom",
      "Nora",
      "Juri",
      "Alva",
      "Ben",
    ];
    for (const [i, name] of names.entries()) {
      const id = String(i);
      game.join(id, name, [0, 1, 2, 3, 4, 6, 7, 10, 9][i]);
      cards.push({
        id,
        role:
          i === 0
            ? role
            : pool.splice(Math.floor(random() * pool.length), 1)[0],
      });
    }
    game.start(0, cards);
    this.memory = game.players.map(() => new Map());
    this.heat = game.players.map(() => 0);
    this.plan = new Map();
    this.log = [];
    this.notes = [];
    this.chat = [];
    this.ballots = [];
    this.lost = [];
    this.speech = null;
    this.pair = [];
  }
  get self() {
    return this.game.players[0];
  }
  get phase() {
    return this.game.phase;
  }
  get options() {
    return this.game.personal("0").options;
  }
  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }
  role(id) {
    return this.game.players[Number(id)].role;
  }
  allies(id) {
    if (!BotMatch.pack(this.role(id))) return [];
    return this.game.players
      .filter((p) => p.id !== id && BotMatch.pack(p.role))
      .map((p) => p.id);
  }
  // Bot decisions use only their own inspection results, known packmates,
  // public debate and the voting record. No look-up of a suspect's secret role.
  suspect(id, targets) {
    const peers = this.allies(id),
      observations = this.memory[id];
    let best = -Infinity,
      result;
    for (const target of targets) {
      let score = this.random() * 3 + this.heat[target];
      if (this.plan.get(id) === target) score += 1.2;
      if (observations.has(target)) score += observations.get(target) ? 9 : -7;
      if (peers.includes(target)) score -= 8;
      if (this.pair.includes(id) && this.pair.includes(target)) score -= 5;
      if (score > best) {
        best = score;
        result = target;
      }
    }
    return result;
  }
  discuss() {
    this.plan.clear();
    this.chat = [];
    this.speech = null;
    this.heat = this.heat.map((value) =>
      Math.min(1.3, Math.max(-1, value * 0.42)),
    );
    const living = this.game.living.map((p) => p.id);
    // Previous public votes matter, especially votes against a night victim.
    const trails = this.ballots.filter(
      (b) => this.lost.includes(b.target) && living.includes(b.id),
    );
    for (const b of trails) this.heat[b.id] += 0.85;
    const remarks = ["doubt", "alibi", "point", "quiet"];
    for (const id of living.filter((id) => id !== "0")) {
      const target = this.suspect(
        id,
        living.filter((other) => other !== id),
      );
      const found = this.memory[id].get(target);
      const trail = trails.find((b) => b.id === target);
      const lastVote = this.ballots.find((b) => b.id === target);
      let kind, prior;
      if (found || (BotMatch.pack(this.role(id)) && this.random() < 0.22)) {
        kind = "vision";
      } else if (trail) {
        kind = "trail";
        prior = trail.target;
      } else if (lastVote && lastVote.target !== id && this.random() < 0.55) {
        kind = "why";
        prior = lastVote.target;
      } else if (lastVote?.target === id) {
        kind = "revenge";
      } else {
        kind = remarks.splice(Math.floor(this.random() * remarks.length), 1)[0];
        if (!remarks.length) remarks.push("doubt", "alibi", "point", "quiet");
      }
      this.plan.set(id, target);
      this.chat.push({ id, target, kind, prior });
    }
    // A small number speak first. The others still cast independent votes.
    this.chat = this.chat
      .map((c) => ({
        ...c,
        rank:
          this.random() +
          (c.kind === "vision" ? 2 : c.kind === "trail" ? 1 : 0),
      }))
      .sort((a, b) => b.rank - a.rank)
      .slice(0, 3);
    for (const c of this.chat)
      this.heat[c.target] += c.kind === "vision" ? 1.5 : 0.45;
  }
  speak(kind, target) {
    if (
      this.phase !== "talk" ||
      this.speech ||
      !this.self.alive ||
      !["accuse", "defend", "vision"].includes(kind) ||
      !this.game.living.some((p) => p.id === target && target !== "0")
    )
      throw Error("Invalid speech");
    this.speech = { id: "0", kind, target };
    this.chat.push(this.speech);
    const listener = this.pick(
      this.game.living.filter((p) => p.id !== "0" && p.id !== target),
    );
    // A public claim can sway the village, but also draws the wolves' attention.
    const contested =
      kind === "vision" &&
      this.chat.some((c) => c.id !== "0" && c.kind === "vision");
    const convinced = this.random() < (contested ? 0.42 : 0.72);
    if (kind === "vision") {
      this.heat[target] += convinced ? 2.45 : 0.35;
      if (!convinced) this.heat[0] += 1.25;
    } else {
      this.heat[target] +=
        (kind === "accuse" ? 1 : -1) * (convinced ? 1.7 : 0.65);
    }
    this.chat.push({
      id: listener.id,
      target,
      kind: convinced ? "agree" : "skeptic",
    });
  }
  bot(id) {
    const opts = this.game.personal(id).options;
    const option = (kind) => opts.find((o) => o.kind === kind);
    const first = opts[0],
      targets = first.targets;
    const choose = (kind, target) => ({ kind, ids: [target] });
    const skip = { kind: "skip", ids: [] };
    switch (first.kind) {
      case "ready":
        return { kind: "ready", ids: [] };
      case "pair": {
        const a = this.pick(targets);
        return {
          kind: "pair",
          ids: [a, this.pick(targets.filter((x) => x !== a))],
        };
      }
      case "inspect": {
        const fresh = targets.filter((t) => !this.memory[id].has(t));
        return choose("inspect", this.pick(fresh.length ? fresh : targets));
      }
      case "protect":
        return choose("protect", this.pick(targets));
      case "consult":
        return choose("consult", this.pick(targets));
      case "bite": {
        if (!this.prey) {
          // Give a new human player a first day at the table.
          const possible = targets.filter(
            (t) =>
              !(this.game.night === 1 && t === "0") &&
              !(this.pair.includes(id) && this.pair.includes(t)),
          );
          const speakers = this.chat.filter(
            (c) => c.kind === "vision" && possible.includes(c.id),
          );
          this.prey =
            speakers.length && this.random() < 0.7
              ? this.pick(speakers).id
              : this.pick(possible.length ? possible : targets);
        }
        return choose(
          option("convert") && this.random() < 0.45 ? "convert" : "bite",
          this.prey,
        );
      }
      case "heal":
      case "poison": {
        if (option("heal") && (targets[0] === id || this.random() < 0.52))
          return choose("heal", targets[0]);
        if (option("poison") && this.game.night > 1 && this.random() < 0.26) {
          return choose("poison", this.suspect(id, option("poison").targets));
        }
        return skip;
      }
      case "vote":
      case "mark":
      case "shoot": {
        const target = this.suspect(id, targets);
        return this.allies(id).includes(target)
          ? skip
          : choose(first.kind, target);
      }
      default:
        throw Error("Unmapped action " + first.kind);
    }
  }
  record(type, data = {}) {
    const entry = { type, night: this.game.night, ...data };
    this.log.push(entry);
    if (data.private) this.notes.push(entry);
  }
  act(id, choice) {
    const { kind, ids } = choice,
      target = ids[0];
    this.game.act(id, { kind, ids, turn: this.game.turn }, 0);
    if (kind === "inspect")
      this.memory[id].set(target, BotMatch.pack(this.role(target)));
    if (kind === "pair") this.pair = ids;
    if (kind === "bite" || kind === "convert") this.prey = target;
    if (kind === "vote") this.ballots.push({ id, target });
    if (kind === "mark") this.mark = target;
    if (kind === "shoot") this.record("shoot", { id, target });
    if (id === "0" && !["skip", "vote", "ready", "shoot"].includes(kind)) {
      this.record(kind, {
        private: true,
        target,
        ids,
        hit: kind === "inspect" ? this.memory[id].get(target) : undefined,
        role: kind === "consult" ? this.role(target) : undefined,
      });
    }
  }
  step(input) {
    const game = this.game,
      phase = this.phase,
      before = game.living.map((p) => p.id);
    const notes = this.self.notes.length,
      oldRole = this.self.role;
    if (phase === "end") throw Error("Game over");
    if (phase === "hunt") this.prey = null;
    if (phase === "dusk") this.mark = null;
    if (phase === "vote" || phase === "runoff") this.ballots = [];
    if (this.options.length) {
      if (!input) throw Error("Player input required");
      this.act("0", input);
    } else if (input) throw Error("Unexpected action");
    for (const p of game.players.slice(1)) {
      if (game.personal(p.id).options.length) this.act(p.id, this.bot(p.id));
    }
    game.advance(0);
    if (oldRole !== this.self.role) this.record("turned", { private: true });
    if (phase === "pair" && this.pair.includes("0"))
      this.record("love", {
        private: true,
        target: this.pair.find((id) => id !== "0"),
      });
    if (
      phase === "hunt" &&
      oldRole === "knight" &&
      this.self.notes.length > notes
    )
      this.record("armour", { private: true });
    if (phase === "vote" || phase === "runoff") {
      const bonus =
        phase === "vote" && before.includes(this.mark) ? this.mark : null;
      const count = {};
      for (const b of this.ballots)
        count[b.target] = (count[b.target] || 0) + 1;
      if (bonus) count[bonus] = (count[bonus] || 0) + 1;
      this.tally = Object.entries(count).sort((a, b) => b[1] - a[1]);
      this.record(phase, { votes: this.ballots, bonus });
    }
    if (this.phase === "dawn" || this.phase === "verdict") {
      this.lost = before.filter((id) => !game.players[id].alive);
      this.lastShot = phase === "shot";
      this.record(this.phase, { ids: this.lost, shot: this.lastShot });
    }
    if (this.phase === "talk") this.discuss();
  }
  next(input) {
    this.step(input);
    // Do not wait on bots, but stop at every human decision and public result.
    while (
      !this.options.length &&
      !["dawn", "verdict", "talk", "end", "runoff"].includes(this.phase)
    )
      this.step();
  }
}
