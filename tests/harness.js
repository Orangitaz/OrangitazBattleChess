// Loads the chess engine out of battlechess.html so it can be tested in Node without a browser.
const fs = require('fs');
const path = require('path');

const HTML = path.join(__dirname, '..', 'battlechess.html');
const read = () => fs.readFileSync(HTML, 'utf8');

// The engine is the <script id="engine" type="text/plain"> block (the page runs it on the main thread for
// the rules and in a Web Worker for the AI).
function engineSource() {
  return read().split('<script id="engine" type="text/plain">')[1].split('</script>')[0];
}

function loadEngine() {
  return new Function(engineSource() + '\nreturn {Pos,think,perft,START,CFG,evaluate,analyze,sqName,notateOn,explainMove,classifyLoss,fmtEval,evalFrac,emptyStats,cleanStats,recordGame,searchID,clearTT,sanOn,canMate,mateMoves,defenderLoses,MATE};')();
}

module.exports = { read, engineSource, loadEngine, HTML };
