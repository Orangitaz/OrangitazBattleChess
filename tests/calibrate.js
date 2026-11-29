#!/usr/bin/env node
// Measures how strong the opponent levels are by playing them against each other and against a fixed
// reference player, and prints the score (win = 1, draw = 1/2).
//
//   node tests/calibrate.js normal ref 40       level A against level B, 40 games, colours alternating
//   node tests/calibrate.js insane hard 12      INSANE_MS=800 shortens Insane's time limit so it finishes sooner
//
// The reference player ("ref") is a plain 2-move searcher that picks a random legal move about 1 time in 10.
// It stands in for an average club player; it is NOT a human, so read the numbers as spacing between levels.
// Each game starts from a random 4-ply opening (rejected if it is already lopsided) so games differ; the
// search table is cleared before every move so the two sides never share what they have learned.
const { loadEngine } = require('./harness');
const E = loadEngine();
E.CFG.ref = { noisy: 1, depth: 2, noise: 60, rand: 0.10 };
if (process.env.INSANE_MS) E.CFG.insane.time = +process.env.INSANE_MS;

// A level is easy | normal | hard | insane | ref, or a trial setting written out in full:
//   n:<depth>:<noise>:<random>        fixed-depth search with noise added to every move's score, and a chance
//                                     of a random move (e.g. n:2:60:0.05)
//   i:<depth>:<ms>[:<noise>:<random>] iterative-deepening search to that depth/time limit
function register(spec) {
  if (E.CFG[spec] || !spec.includes(':')) return spec;
  const p = spec.split(':'), num = i => (p[i] === undefined ? 0 : +p[i]);
  E.CFG[spec] = p[0] === 'n' ? { noisy: 1, depth: num(1), noise: num(2), rand: num(3) }
                             : { depth: num(1), time: num(2), openDepth: 3, openNoise: 12, rand: num(4) };
  return spec;
}
const [A, B, N] = [process.argv[2], process.argv[3], +(process.argv[4] || process.env.GAMES || 40)];
if (!A || !B) { console.error('usage: node tests/calibrate.js <levelA> <levelB> [games]'); process.exit(1); }
register(A); register(B);
const VALS = [0, 1, 3, 3, 5, 9, 0];
const material = pos => { let s = 0; for (const p of pos.b) s += p > 0 ? VALS[p] : -VALS[-p]; return s; };

function startPosition() {
  const pos = new E.Pos(E.START);
  for (let tries = 0; tries < 50; tries++) {
    pos.load(E.START);
    for (let i = 0; i < 4; i++) { const l = pos.legal(); pos.make(l[(Math.random() * l.length) | 0]); }
    if (pos.legal().length && Math.abs(E.evaluate(pos)) < 120) return pos;
  }
  pos.load(E.START);
  return pos;
}
// returns 1 if white won, 0 if black won, 0.5 for a draw
function playGame(whiteLevel, blackLevel) {
  const pos = startPosition();
  let streak = 0, lastSign = 0;
  for (let ply = 0; ply < 260; ply++) {
    const legal = pos.legal();
    if (!legal.length) return pos.inCheck() ? (pos.side === 1 ? 0 : 1) : 0.5;
    if (pos.half >= 100 || pos.repCount() >= 3 || pos.insufficient()) return 0.5;
    const d = material(pos), sign = d >= 9 ? 1 : d <= -9 ? -1 : 0;   // a queen or more up for 8 plies in a row: decided
    if (sign && sign === lastSign) streak++; else streak = sign ? 1 : 0;
    lastSign = sign;
    if (streak >= 8) return sign > 0 ? 1 : 0;
    E.clearTT();
    const r = E.think(pos, pos.side === 1 ? whiteLevel : blackLevel);
    pos.make(r.move);
  }
  const d = material(pos);
  return d >= 3 ? 1 : d <= -3 ? 0 : 0.5;
}

let score = 0, w = 0, d = 0, l = 0;
const scores = [];
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const aWhite = i % 2 === 0;
  const r = aWhite ? playGame(A, B) : 1 - playGame(B, A);
  scores.push(r); score += r;
  if (r === 1) w++; else if (r === 0) l++; else d++;
}
const mean = score / N;
const sd = Math.sqrt(scores.reduce((a, x) => a + (x - mean) ** 2, 0) / Math.max(1, N - 1));
const ci = 1.96 * sd / Math.sqrt(N);
console.log(`${A} vs ${B}: ${N} games  +${w} =${d} -${l}  ${A} scores ${(mean * 100).toFixed(1)}% (+-${(ci * 100).toFixed(1)})  [${((Date.now() - t0) / 1000).toFixed(0)}s]`);
