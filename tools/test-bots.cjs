// Run from the site root with node tools/test-bots.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const BotMatch = vm.runInNewContext(
  ["engine.js", "match.js"].map((p) => fs.readFileSync(p, "utf8")).join("\n") +
    "\nBotMatch",
);
let seed = 4137;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const winners = {},
  actions = new Set(),
  phases = new Set();
let games = 0,
  nightCount = 0,
  max = 0;
for (const role of BotMatch.roles) {
  for (let trial = 0; trial < 100; trial++) {
    const m = new BotMatch(role, rand);
    assert.equal(m.self.role, role);
    assert.equal(m.game.players.length, 9);
    assert.equal(m.game.players.filter((p) => BotMatch.pack(p.role)).length, 2);
    while (m.phase !== "end") {
      assert.ok(m.game.turn < 200, "Game stalled " + role);
      phases.add(m.phase);
      if (m.phase === "talk" && m.self.alive) {
        m.speak(
          m.pick(["accuse", "defend", "vision"]),
          m.game.living.find((p) => p.id !== "0").id,
        );
        assert.throws(() => m.speak("accuse", "0"));
      }
      const avail = m.options;
      const option = m.pick(avail.filter((o) => o.kind !== "skip"));
      let input;
      if (option) {
        const { kind, count, targets } = option;
        actions.add(kind);
        const pool = [...targets];
        const ids = Array.from(
          { length: count },
          () => pool.splice(Math.floor(rand() * pool.length), 1)[0],
        );
        input = { kind, ids };
        if (kind !== "ready" && rand() < 0.12)
          input = { kind: "skip", ids: [] };
      }
      m.next(input);
      if (input?.kind === "inspect")
        assert.ok(
          m.notes.some(
            (n) => n.type === "inspect" && n.target === input.ids[0],
          ),
        );
      if (m.phase === "vote") assert.ok(m.self.alive);
    }
    const w = m.game.winner;
    assert.ok(
      ["Das Dorf", "Das Rudel", "Der Narr", "Unentschieden"].includes(w),
    );
    assert.ok(m.game.record(0).roster.length === 9);
    winners[w] = (winners[w] || 0) + 1;
    games++;
    nightCount += m.game.night;
    max = Math.max(max, m.game.night);
  }
}
for (const choice of [
  "pair",
  "inspect",
  "bite",
  "convert",
  "poison",
  "heal",
  "shoot",
  "protect",
  "mark",
  "consult",
  "vote",
])
  assert.ok(actions.has(choice), choice);
assert.ok(
  phases.has("runoff") &&
    winners["Das Dorf"] &&
    winners["Das Rudel"] &&
    winners["Der Narr"],
);
console.log({ games, winners, meanNights: nightCount / games, max });
