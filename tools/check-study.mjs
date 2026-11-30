// Has the computer look hard at every claim a study makes. Run by hand:
//   node tools/check-study.mjs <study id> [ms a search] [workers] [engine folder]
// It lists recommended moves that give much away, "tempting" moves that are not
// clearly worse than the answer, and punishing replies that are not good ones.
// A line here is a question for the writer, not proof of a mistake.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import path from 'node:path';

const GIVES_AWAY = 60; // hundredths of a pawn
const CLEARLY_WORSE = 30;

const load = (folder, file) => import(pathToFileURL(path.join(folder, file)).href);
const here = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

if (isMainThread) {
  const [id, ms = '3000', workers = '4', engine = here] = process.argv.slice(2);
  const { loadStudy } = await load(here, 'src/learn/catalog.js');
  const { replay } = await load(here, 'src/learn/study-check.js');
  const study = await loadStudy(id);
  if (!study) {
    console.error(`No readable study called ${id}`);
    process.exit(1);
  }

  const claims = []; // { name, line, move, answer?, reply? }
  const along = (nodes, line, name) => {
    const moves = [...line];
    nodes.forEach((node, i) => {
      claims.push({ name: `${name} move ${i + 1}`, line: [...moves], move: node.move });
      moves.push(node.move);
    });
  };
  along(study.moves.main, [], 'main');
  const main = study.moves.main.map(node => node.move);
  for (const side of study.moves.sides) along(side.moves, main.slice(0, side.at), side.id);
  const choice = (name, line, answer, item) => {
    claims.push({ name, line, move: answer });
    for (const other of item.tempting) {
      claims.push({ name: `${name} tempting`, line, move: other.move, answer, reply: other.reply });
    }
  };
  for (const [key, ask] of Object.entries(study.game.asks)) {
    const at = Number(key);
    choice(`game half-move ${at}`, study.game.moves.slice(0, at), study.game.moves[at], ask);
  }
  study.tests.forEach((item, i) => choice(`test ${i + 1}`, item.line, item.answer, item));
  if (!replay([])) throw new Error('no start position');

  console.log(`${claims.length} claims to look at`);
  const queue = claims.slice();
  const notes = [];
  await Promise.all(Array.from({ length: Number(workers) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(fileURLToPath(import.meta.url), {
      workerData: { engine: path.resolve(engine), ms: Number(ms) },
    });
    const give = () => {
      const claim = queue.shift();
      if (claim) worker.postMessage(claim);
      else worker.terminate().then(resolve);
    };
    worker.on('message', (found) => { notes.push(...found); give(); });
    worker.on('error', reject);
    give();
  })));
  for (const note of notes.sort()) console.log(note);
  console.log(`FINAL ${claims.length} claims, ${notes.length} to look at again`);
} else {
  const { engine, ms } = workerData;
  const E = await load(engine, 'src/engine/index.js');
  const { createMaster } = await load(engine, 'src/bot/master/search.js');
  // An engine folder with a file called USE_NET judges with its neural network.
  let judging = () => ({});
  if (existsSync(path.join(engine, 'USE_NET'))) {
    const { createJudge } = await load(engine, 'src/bot/grand/judge.js');
    const { readNet } = await load(engine, 'src/bot/grand/network.js');
    const { NET } = await load(engine, 'src/bot/grand/net.js');
    const net = readNet(NET);
    judging = () => ({ judge: createJudge(net) });
  }
  const uci = m => E.squareName(m.from) + E.squareName(m.to) + (m.promotion?.toLowerCase() ?? '');
  const play = (position, name) => E.applyMove(position, E.legalMoves(position).find(m => uci(m) === name));
  const look = (position) => {
    if (!E.legalMoves(position).length) return { score: E.inCheck(position) ? -100000 : 0, move: null };
    const found = createMaster(judging()).search(position, { timeMs: ms, random: () => 0.5 });
    return { score: found.score, move: found.move && uci(found.move) };
  };
  const pawns = score => (score / 100).toFixed(2);

  parentPort.on('message', ({ name, line, move, answer, reply }) => {
    const position = line.reduce(play, E.parseFen(E.START_FEN));
    const found = [];
    const after = play(position, move);
    const value = -look(after).score;
    const text = `${name}: ${line.length} half moves in, ${move}`;
    if (answer === undefined) {
      const best = look(position);
      if (best.move !== move && best.score - value > GIVES_AWAY) {
        found.push(`RECOMMENDED ${text} scores ${pawns(value)}, the computer prefers ${best.move} ${pawns(best.score)}`);
      }
    } else {
      const right = -look(play(position, answer)).score;
      if (right - value < CLEARLY_WORSE) {
        found.push(`TEMPTING ${text} scores ${pawns(value)}, the answer ${answer} ${pawns(right)}`);
      }
      if (reply) {
        const best = look(after);
        const replied = -look(play(after, reply)).score;
        if (best.move !== reply && best.score - replied > GIVES_AWAY) {
          found.push(`REPLY ${text}: ${reply} scores ${pawns(replied)}, better ${best.move} ${pawns(best.score)}`);
        }
      }
    }
    parentPort.postMessage(found);
  });
}
