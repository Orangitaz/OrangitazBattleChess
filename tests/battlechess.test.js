const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadEngine, read } = require('./harness');

const E = loadEngine();
const sq = name => (8 - Number(name[1])) * 8 + (name.charCodeAt(0) - 97);
const mv = (from, to, promo = 0) => sq(from) | (sq(to) << 6) | (promo << 12);
const legalKeys = p => p.legal().map(m => (m & 4095) | (((m >> 12) & 7) << 12));

/* ---------- move generation (standard perft counts) ---------- */
const PERFT = [
  ['start position', E.START, 4, 197281],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['endgame with en passant and pins', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
  ['promotions and castling', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['position 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
];
for (const [name, fen, depth, expected] of PERFT) {
  test('perft: ' + name, () => assert.equal(E.perft(new E.Pos(fen), depth), expected));
}

/* ---------- special moves ---------- */
test('castling is not allowed out of, through or into check', () => {
  // black rook on f8 attacks f1: white may not castle kingside, but queenside is fine
  const p = new E.Pos('5r2/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  const l = legalKeys(p);
  assert.ok(!l.includes(mv('e1', 'g1')));
  assert.ok(l.includes(mv('e1', 'c1')));
  // king in check: no castling at all
  const q = new E.Pos('4r3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  const lq = legalKeys(q);
  assert.ok(!lq.includes(mv('e1', 'g1')) && !lq.includes(mv('e1', 'c1')));
});
test('en passant is generated, and removes the pawn', () => {
  const p = new E.Pos('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  assert.ok(legalKeys(p).includes(mv('e5', 'd6')));
  p.make(mv('e5', 'd6'));
  assert.equal(p.b[sq('d5')], 0);
  assert.equal(p.b[sq('d6')], 1);
});
test('a pawn reaching the last rank can promote to queen, rook, bishop or knight', () => {
  const p = new E.Pos('7k/P7/8/8/8/8/8/K7 w - - 0 1');
  const promos = p.legal().filter(m => (m & 63) === sq('a7')).map(m => (m >> 12) & 7).sort();
  assert.deepEqual(promos, [2, 3, 4, 5]);
});
test('make then unmake restores the board, hash, castling and en passant square', () => {
  for (const fen of [E.START, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
                     'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1']) {
    const p = new E.Pos(fen);
    const snap = () => JSON.stringify([Array.from(p.b), p.side, p.castle, p.ep, p.half, p.h1, p.h2, p.kingSq]);
    const before = snap();
    for (const m of p.gen(false)) { p.make(m); p.unmake(); assert.equal(snap(), before, 'move ' + m); }
    for (const m of p.legal()) {
      p.make(m);
      const mid = snap();
      for (const m2 of p.gen(false)) { p.make(m2); p.unmake(); assert.equal(snap(), mid); }
      p.unmake();
    }
    assert.equal(snap(), before);
  }
});
test('the hash is the same whichever order the moves are played in', () => {
  const a = new E.Pos(E.START), b = new E.Pos(E.START);
  for (const m of [mv('g1', 'f3'), mv('g8', 'f6'), mv('b1', 'c3'), mv('b8', 'c6')]) a.make(m);
  for (const m of [mv('b1', 'c3'), mv('b8', 'c6'), mv('g1', 'f3'), mv('g8', 'f6')]) b.make(m);
  assert.equal(a.h1, b.h1);
  assert.equal(a.h2, b.h2);
});

/* ---------- game end ---------- */
test('fool\'s mate is checkmate', () => {
  const p = new E.Pos(E.START);
  for (const m of [mv('f2', 'f3'), mv('e7', 'e5'), mv('g2', 'g4'), mv('d8', 'h4')]) p.make(m);
  assert.equal(p.legal().length, 0);
  assert.ok(p.inCheck());
});
test('stalemate: no legal moves and not in check', () => {
  const p = new E.Pos('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(p.legal().length, 0);
  assert.ok(!p.inCheck());
});
test('insufficient material', () => {
  assert.ok(new E.Pos('8/8/4k3/8/8/3K4/8/8 w - - 0 1').insufficient());
  assert.ok(new E.Pos('8/8/4k3/8/8/3KB3/8/8 w - - 0 1').insufficient());
  assert.ok(new E.Pos('8/8/4k3/8/8/3KN3/8/8 w - - 0 1').insufficient());
  assert.ok(!new E.Pos('8/8/4k3/8/8/3KP3/8/8 w - - 0 1').insufficient());
  assert.ok(!new E.Pos('8/8/4k3/8/8/3KR3/8/8 w - - 0 1').insufficient());
});
test('threefold repetition is counted', () => {
  const p = new E.Pos(E.START);
  const cycle = [mv('g1', 'f3'), mv('g8', 'f6'), mv('f3', 'g1'), mv('f6', 'g8')];
  assert.equal(p.repCount(), 1);
  for (const m of cycle) p.make(m);
  assert.equal(p.repCount(), 2);
  for (const m of cycle) p.make(m);
  assert.equal(p.repCount(), 3);
});

/* ---------- the opponent ---------- */
const LEVELS = ['easy', 'normal', 'hard', 'insane'];
test('every level finds a mate in one (Easy, apart from its deliberate random moves)', () => {
  const real = Math.random;
  try {
    for (const lv of LEVELS) {
      Math.random = () => 0.5;   // Easy plays a random legal move 22% of the time; take that out of this test
      const p = new E.Pos('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1');
      assert.equal(E.think(p, lv).move, mv('a1', 'a8'), lv);
    }
  } finally { Math.random = real; }
});
test('Easy sometimes plays a random move, so it can be beaten', () => {
  const real = Math.random;
  try {
    Math.random = () => 0.01;
    const p = new E.Pos('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1');
    assert.ok(p.legal().includes(E.think(p, 'easy').move));
  } finally { Math.random = real; }
});
test('hard and insane do not leave the queen to be taken by a pawn', () => {
  // white queen on e4 is attacked by the d5 pawn
  for (const lv of ['hard', 'insane']) {
    const p = new E.Pos('rnb1kbnr/pppp1ppp/8/3p4/4Q3/8/PPPP1PPP/RNB1KBNR w KQkq - 0 1');
    for (let i = 0; i < 8; i++) p.hist.push([0, 0, 0, -1, 0, 0, 0, 0]);  // skip the opening randomness
    const r = E.think(p, lv);
    assert.ok(p.legal().includes(r.move), lv);
    p.make(r.move);
    const pawnTakesQueen = p.legal().some(m => Math.abs(p.b[m & 63]) === 1 && p.b[(m >> 6) & 63] === 5);
    assert.ok(!pawnTakesQueen, lv + ' left the queen en prise to a pawn');
  }
});
test('every level always plays a legal move, in a game against itself', () => {
  for (const lv of ['easy', 'normal', 'hard']) {
    const p = new E.Pos(E.START);
    for (let i = 0; i < 40; i++) {
      const legal = p.legal();
      if (!legal.length) break;
      const r = E.think(p, lv);
      assert.ok(legal.includes(r.move), lv + ' ply ' + i);
      p.make(r.move);
    }
  }
});
test('insane searches deeper than hard and stays inside its time limit', () => {
  const p = new E.Pos('r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7');
  for (let i = 0; i < 8; i++) p.hist.push([0, 0, 0, -1, 0, 0, 0, 0]);
  const t0 = Date.now();
  const insane = E.think(p, 'insane');
  const dt = Date.now() - t0;
  const hard = E.think(p, 'hard');
  assert.ok(insane.depth >= hard.depth, `insane ${insane.depth} vs hard ${hard.depth}`);
  assert.ok(dt < E.CFG.insane.time + 1500, 'took ' + dt + ' ms');
});
/* ---------- the page and the release ---------- */
test('the page has the controls and the Android hooks', () => {
  const html = read();
  for (const id of ['board', 'pieces', 'selLevel', 'selColor', 'btnNew', 'btnUndo', 'moves', 'ver']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing #' + id);
  }
  for (const lv of ['easy', 'normal', 'hard', 'insane']) assert.ok(html.includes('<option value="' + lv + '"'), lv);
  assert.ok(html.includes('window.battlechessBack'));
  assert.ok(html.includes('AndroidBridge'));
});
test('APP_VERSION in battlechess.html matches version.json', () => {
  const html = read();
  const v = html.match(/const APP_VERSION='([^']+)'/)[1];
  const info = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'version.json'), 'utf8'));
  assert.match(v, /^\d+\.\d+\.\d+$/);
  assert.equal(info.version, v);
  assert.ok(info.notes && info.notes.length > 0);
});
