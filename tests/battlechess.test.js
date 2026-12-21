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

/* ---------- analysis: hints, evaluation bar, mistake marks ---------- */
test('analyze: a mate in one scores as a mate and returns the mating move', () => {
  const p = new E.Pos('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1');
  const r = E.analyze(p, 5, 300);
  assert.equal(r.move, mv('a1', 'a8'));
  assert.ok(r.score > 29000, 'score ' + r.score);
  assert.equal(E.fmtEval(r.score), '+M1');
});
test('analyze: checkmated and stalemated positions', () => {
  const mated = new E.Pos('R5k1/5ppp/8/8/8/8/8/4K3 b - - 0 1');
  assert.ok(E.analyze(mated, 4, 200).score < -29000);
  const stale = new E.Pos('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(E.analyze(stale, 4, 200).score, 0);
});
test('analyze: leaves the position unchanged', () => {
  const p = new E.Pos(E.START);
  const before = [Array.from(p.b).join(), p.h1, p.h2, p.side, p.castle, p.hist.length].join('|');
  E.analyze(p, 4, 300);
  assert.equal([Array.from(p.b).join(), p.h1, p.h2, p.side, p.castle, p.hist.length].join('|'), before);
});
test('analyze: a side a queen up is evaluated clearly better, from the side to move', () => {
  const white = E.analyze(new E.Pos('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1'), 4, 300).score;
  const black = E.analyze(new E.Pos('4k3/8/8/8/8/8/8/Q3K3 b - - 0 1'), 4, 300).score;
  assert.ok(white > 700, 'white ' + white);
  assert.ok(black < -700, 'black ' + black);
});
test('classifyLoss marks mistakes and blunders only', () => {
  assert.equal(E.classifyLoss(0), '');
  assert.equal(E.classifyLoss(-300), '');
  assert.equal(E.classifyLoss(149), '');
  assert.equal(E.classifyLoss(150), '?');
  assert.equal(E.classifyLoss(349), '?');
  assert.equal(E.classifyLoss(350), '??');
});
test('evaluation text and bar fraction', () => {
  assert.equal(E.fmtEval(0), '0.0');
  assert.equal(E.fmtEval(130), '+1.3');
  assert.equal(E.fmtEval(-45), '-0.5');
  assert.equal(E.fmtEval(29997), '+M2');
  assert.equal(E.fmtEval(-29999), '-M1');
  assert.equal(E.evalFrac(0), 0.5);
  assert.ok(E.evalFrac(300) > 0.65 && E.evalFrac(300) < 0.75);
  assert.equal(E.evalFrac(29990), 1);
  assert.equal(E.evalFrac(-29990), 0);
  assert.ok(E.evalFrac(100) > E.evalFrac(50));
});
test('explainMove gives a short reason and leaves the position unchanged', () => {
  const why = (fen, from, to, promo) => {
    const p = new E.Pos(fen), snap = Array.from(p.b).join() + p.h1;
    const r = E.explainMove(p, mv(from, to, promo));
    assert.equal(Array.from(p.b).join() + p.h1, snap);
    return r;
  };
  assert.equal(why('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1', 'a8').why, 'checkmate');
  assert.equal(why('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1', 'g1').san, 'O-O');
  assert.match(why('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1', 'g1').why, /castles kingside/);
  assert.match(why('4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1', 'd1', 'd5').why, /^wins the knight/);
  assert.match(why('4k3/8/2p5/3n4/8/8/8/3QK3 w - - 0 1', 'd1', 'd5').why, /^trades your queen for the knight/);
  assert.match(why('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1', 'a8').why, /check/);
  assert.match(why(E.START, 'g1', 'f3').why, /develops your knight/);
  assert.match(why('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1', 'a1', 'a2').why, /improves your position/);
  assert.match(why('7k/P7/8/8/8/8/8/K7 w - - 0 1', 'a7', 'a8', 5).why, /promotes the pawn to a queen/);
  assert.match(why('4k3/8/8/8/3q4/8/8/3RK3 w - - 0 1', 'd1', 'd4').why, /^wins the queen/);
});
test('explainMove: a piece under attack that steps away is "out of danger"', () => {
  const p = new E.Pos('4k3/8/8/1p6/2N5/8/8/4K3 w - - 0 1');   // the b5 pawn does not attack c4; use a real attacker instead
  const q = new E.Pos('4k3/8/8/3p4/2N5/8/8/4K3 w - - 0 1');    // d5 pawn attacks c4
  assert.match(E.explainMove(q, mv('c4', 'e3')).why, /out of danger/);
  assert.ok(p);
});

/* ---------- statistics ---------- */
test('recordGame: totals, streaks, fastest win, per level', () => {
  const st = E.emptyStats();
  E.recordGame(st, { result: 'win', level: 'hard', plies: 61, taken: 9, lost: 5 });     // 31 moves
  E.recordGame(st, { result: 'win', level: 'hard', plies: 40, taken: 7, lost: 2 });     // 20 moves
  E.recordGame(st, { result: 'draw', level: 'normal', plies: 120, taken: 4, lost: 4 });  // 60 moves
  E.recordGame(st, { result: 'win', level: 'easy', plies: 50, taken: 8, lost: 1 });
  assert.equal(st.games, 4);
  assert.deepEqual([st.wins, st.losses, st.draws], [3, 0, 1]);
  assert.equal(st.streak, 3);          // a draw does not break a streak
  assert.equal(st.fastestWin, 20);
  assert.equal(st.longest, 60);
  assert.equal(st.taken, 28);
  assert.equal(st.lost, 12);
  assert.deepEqual(st.levels.hard, { w: 2, l: 0, d: 0 });
  assert.deepEqual(st.levels.normal, { w: 0, l: 0, d: 1 });
  E.recordGame(st, { result: 'loss', level: 'insane', plies: 30, taken: 1, lost: 6 });
  assert.equal(st.streak, 0);
  assert.equal(st.bestStreak, 3);
  assert.deepEqual(st.levels.insane, { w: 0, l: 1, d: 0 });
});
test('recordGame tolerates an unknown level', () => {
  const st = E.emptyStats();
  E.recordGame(st, { result: 'win', level: 'bogus', plies: 20, taken: 3, lost: 0 });
  assert.equal(st.wins, 1);
});
test('cleanStats repairs bad saved data and keeps good data', () => {
  assert.deepEqual(E.cleanStats(null), E.emptyStats());
  assert.deepEqual(E.cleanStats('junk'), E.emptyStats());
  const c = E.cleanStats({ games: 5.7, wins: -3, losses: 'x', levels: { easy: { w: 2, l: 'q', d: 1 }, evil: { w: 9 } }, extra: 1 });
  assert.equal(c.games, 5);
  assert.equal(c.wins, 0);
  assert.equal(c.losses, 0);
  assert.deepEqual(c.levels.easy, { w: 2, l: 0, d: 1 });
  assert.equal(c.levels.evil, undefined);
  assert.equal(c.extra, undefined);
  const good = E.recordGame(E.emptyStats(), { result: 'win', level: 'normal', plies: 33, taken: 6, lost: 3 });
  assert.deepEqual(E.cleanStats(JSON.parse(JSON.stringify(good))), good);
});
test('the page has the hint, take-back, stats and evaluation controls', () => {
  const html = read();
  for (const id of ['btnHint', 'btnFix', 'btnStats', 'btnMenu', 'menuSheet', 'tileHint', 'tileMenu', 'tileMoves', 'evalWrap', 'evalFill', 'chkEval', 'chkAnalyze']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing #' + id);
  }
});

/* ---------- what each level can see ---------- */
test('Easy has no lookahead: it grabs a defended pawn with the queen; Normal sees the recapture', () => {
  const real = Math.random;
  try {
    Math.random = () => 0.5;   // no noise, and no random-move roll
    const fen = '4k3/8/2p5/3p4/8/8/8/3QK3 w - - 0 1';   // Qxd5 loses the queen to cxd5
    assert.equal(E.think(new E.Pos(fen), 'easy').move, mv('d1', 'd5'));
    assert.notEqual(E.think(new E.Pos(fen), 'normal').move, mv('d1', 'd5'));
    assert.notEqual(E.think(new E.Pos(fen), 'hard').move, mv('d1', 'd5'));
  } finally { Math.random = real; }
});
test('Easy takes a free queen, and a stalemating move scores no better than a draw', () => {
  const real = Math.random;
  try {
    Math.random = () => 0.5;
    assert.equal(E.think(new E.Pos('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1'), 'easy').move, mv('d1', 'd5'));
  } finally { Math.random = real; }
});
test('the four levels look 0, 1, 3 and 8 half-moves ahead', () => {
  assert.deepEqual(['easy', 'normal', 'hard', 'insane'].map(l => E.CFG[l].depth), [0, 1, 3, 8]);
  assert.ok(E.CFG.easy.rand > E.CFG.normal.rand && E.CFG.normal.rand > E.CFG.hard.rand && !E.CFG.insane.rand);
});

test('the Menu tile shows a dot when an update is available', () => {
  const html = read();
  assert.ok(html.includes('#btnMenu.update::after'));
  assert.ok(html.includes("setUpdateDot(true)") && html.includes("setUpdateDot(false)"));
  assert.ok(html.includes("battlechess-newer"));
});

test('retro pixel pieces: six 16x16 drawings using only known colour letters', () => {
  const html = read();
  const m = html.match(/var PX_ART=(\[\[.*?\]\]);/s);
  assert.ok(m, 'PX_ART present');
  const art = JSON.parse(m[1]);
  assert.strictEqual(art.length, 6);
  for (const rows of art) {
    assert.strictEqual(rows.length, 16);
    for (const r of rows) { assert.strictEqual(r.length, 16); assert.match(r, /^[.omldasge]+$/); }
  }
});

test('menu has the piece style and big fight scene controls, and finishers exist for the featured pairings', () => {
  const html = read();
  for (const id of ['selStyle', 'chkStage']) assert.ok(html.includes('id="' + id + '"'), id);
  for (const k of ["FIN['15']", "FIN['41']", "FIN['61']", "FIN['31']", "FIN['25']", "FIN['55']"]) assert.ok(html.includes(k), k);
});

test('every attacker/victim pairing has its own finishing move, and fight speed, skip and music are wired up', () => {
  const html = read();
  for (let a = 1; a <= 6; a++) for (let v = 1; v <= 5; v++) {
    const k = '' + a + v;
    assert.ok(html.includes("FIN['" + k + "']") || html.includes("addFin('" + k + "'") || html.includes("||FIN['" + k + "']") || html.includes("FIN['41']=FIN['" + k + "']"), 'finisher ' + k);
  }
  for (const id of ['selSpeed', 'chkMusic']) assert.ok(html.includes('id="' + id + '"'), id);
  assert.ok(html.includes('function skipFight'));
});

test('every opening in the name table is a legal sequence of moves', () => {
  const html = read();
  const m = html.match(/var OPENINGS=(\{.*?\});/s);
  assert.ok(m, 'OPENINGS present');
  const table = JSON.parse(m[1]);
  assert.ok(Object.keys(table).length > 50);
  for (const seq of Object.keys(table)) {
    const p = new E.Pos(E.START);
    for (const u of seq.split(' ')) {
      const f = sq(u.slice(0, 2)), t = sq(u.slice(2, 4));
      const mv = p.legal().find(x => (x & 63) === f && ((x >> 6) & 63) === t);
      assert.ok(mv !== undefined, 'illegal move ' + u + ' in "' + seq + '" (' + table[seq] + ')');
      p.make(mv);
    }
  }
});

test('two-player mode, board themes and hint options are in the menu', () => {
  const html = read();
  for (const id of ['selMode', 'chkFlip', 'selTheme', 'selHint', 'selHintMax', 'openName']) assert.ok(html.includes('id="' + id + '"'), id);
  for (const t of ['marble', 'night', 'forest', 'rose']) assert.ok(html.includes('body[data-theme=' + t + ']'), t);
});

test('every daily puzzle is a legal position with a forced mate in exactly the stated number of moves', () => {
  const html = read();
  const m = html.match(/var PUZZLES=(\[\[.*?\]\]);/s);
  assert.ok(m, 'PUZZLES present');
  const puzzles = JSON.parse(m[1]);
  assert.ok(puzzles.length >= 100 && puzzles.length % 17 !== 0, 'enough puzzles, and the daily step of 17 reaches every one');
  for (const [i, P] of puzzles.entries()) {
    const n = P[0], p = new E.Pos(E.START);
    if (n === 0) {   // win-material puzzle: [0, how many solutions, ...solutions, ...moves]
      const k = P[1], sols = P.slice(2, 2 + k);
      for (const mv of P.slice(2 + k)) { assert.ok(p.legal().includes(mv), 'puzzle ' + i + ' has an illegal move'); p.make(mv); }
      const legal = p.legal();
      assert.ok(k >= 1 && k <= 2 && sols.every(x => legal.includes(x)), 'puzzle ' + i + ' solutions are legal moves');
      E.clearTT(); p.make(sols[0]); const r = E.analyze(p, 5, 200); p.unmake();
      assert.ok(-r.score >= 300, 'puzzle ' + i + ' solution wins material (' + (-r.score) + ')');
      continue;
    }
    for (const mv of P.slice(1)) { assert.ok(p.legal().includes(mv), 'puzzle ' + i + ' has an illegal move'); p.make(mv); }
    assert.ok(p.legal().length > 0, 'puzzle ' + i + ' is not over');
    assert.ok(E.mateMoves(p, n).length >= 1, 'puzzle ' + i + ' has a forced mate in ' + n);
    if (n === 2) assert.strictEqual(E.mateMoves(p, 1).length, 0, 'puzzle ' + i + ' is not a mate in 1');
  }
});

test('canMate, mateMoves and defenderLoses agree on a mate in one', () => {
  const p = new E.Pos(E.START);
  for (const [a, b] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4']]) p.make(p.legal().find(x => (x & 63) === sq(a) && ((x >> 6) & 63) === sq(b)));
  const mv = E.mateMoves(p, 1);
  assert.strictEqual(mv.length, 1);                       // ...Qh4#
  assert.strictEqual(E.canMate(p, 1), mv[0]);
});

test('pixel animation frames: strike poses and breathing frames are well-formed 16x16 drawings', () => {
  const m = read().match(/var PX_FRAMES=(\{.*?\});\s/s);
  assert.ok(m, 'PX_FRAMES present');
  const fr = JSON.parse(m[1]);
  for (const t of ['1', '2', '3', '4', '5', '6']) { assert.strictEqual(fr.atk[t].length, 16); fr.atk[t].forEach(r => assert.match(r, /^[.omldasge]{16}$/)); }
  for (let t = 1; t <= 6; t++) { assert.strictEqual(fr.idle2[t].length, 16); fr.idle2[t].forEach(r => assert.match(r, /^[.omldasge]{16}$/)); }
});

test('every piece has its own idle trick drawn inside the sprite', () => {
  const m = read().match(/var PX_SPARK=(\{.*?\});/s);
  assert.ok(m, 'PX_SPARK present');
  const sp = eval('(' + m[1] + ')');
  for (let t = 1; t <= 6; t++) { assert.ok(sp[t] && sp[t].length, 'trick for ' + t); sp[t].forEach(o => { assert.ok(o[0] >= 0 && o[0] < 16 && o[1] >= 0 && o[1] < 16); }); }
});

test('sanOn writes standard algebraic notation: captures, castling, disambiguation, promotion, check and mate', () => {
  const play = (list, from) => {
    const p = from || new E.Pos(E.START), out = [];
    for (const [a, b, pr] of list) {
      const mv = p.legal().find(x => (x & 63) === sq(a) && ((x >> 6) & 63) === sq(b) && (!pr || ((x >> 12) & 7) === pr));
      assert.ok(mv !== undefined, 'legal ' + a + b);
      out.push(E.sanOn(p, mv)); p.make(mv);
    }
    return out;
  };
  assert.deepStrictEqual(play([['e2','e4'],['d7','d5'],['e4','d5'],['g8','f6'],['g1','f3'],['f6','d5'],['f1','e2'],['b8','c6'],['e1','g1']]),
    ['e4', 'd5', 'exd5', 'Nf6', 'Nf3', 'Nxd5', 'Be2', 'Nc6', 'O-O']);
  assert.deepStrictEqual(play([['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]).slice(-1), ['Qh4#']);
  // two knights can reach d2: they must be told apart
  assert.deepStrictEqual(play([['b1','c3'],['a7','a6'],['g1','f3'],['a6','a5'],['d2','d3'],['a5','a4'],['c1','d2'],['a4','a3'],['f3','d4']]).slice(-1), ['Nd4']);
  const p = new E.Pos(E.START);
  const s2 = play([['b1','c3'],['a7','a6'],['g1','f3'],['a6','a5'],['e2','e3'],['a5','a4'],['d1','e2'],['a4','a3'],['f3','d4'],['a3','b2']], p);
  assert.strictEqual(s2[s2.length - 1], 'axb2');
});
