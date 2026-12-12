import { createInterface, type Interface } from 'node:readline';
import { guessHint, judge, MOVES, parseMove, REACTION_LIMIT_MS, SNIPPETS, typingWin, wordsPerMinute } from '../domain/games.js';

class Quit extends Error {}
const random = (n: number) => Math.floor(Math.random() * n);

function ask(rl: Interface, question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const closed = () => reject(new Quit());
    rl.once('close', closed);
    rl.question(question, (answer) => {
      rl.off('close', closed);
      resolve(answer);
    });
  });
}

async function guess(rl: Interface): Promise<boolean> {
  const secret = 1 + random(50);
  console.log('I am thinking of a number from 1 to 50. You get 5 tries.');
  for (let left = 5; left > 0; ) {
    const n = Number(await ask(rl, `(${left} left) > `));
    if (!Number.isInteger(n) || n < 1 || n > 50) continue;
    left -= 1;
    const hint = guessHint(secret, n);
    if (hint === 'correct') return true;
    console.log(hint);
  }
  console.log(`It was ${secret}.`);
  return false;
}

async function rps(rl: Interface): Promise<boolean> {
  let you = 0;
  let cat = 0;
  console.log('Rock, paper, scissors (r/p/s). First to 2.');
  while (you < 2 && cat < 2) {
    const move = parseMove(await ask(rl, '> '));
    if (!move) continue;
    const mine = MOVES[random(3)]!;
    const result = judge(move, mine);
    if (result === 'win') you += 1;
    if (result === 'lose') cat += 1;
    console.log(`I play ${mine}: ${result}  (you ${you}, me ${cat})`);
  }
  return you === 2;
}

async function typing(rl: Interface): Promise<boolean> {
  const target = SNIPPETS[random(SNIPPETS.length)]!;
  console.log(`Type this exactly, then Enter:\n\n    ${target}\n`);
  const start = Date.now();
  const typed = await ask(rl, '    ');
  const ms = Date.now() - start;
  console.log(typed === target ? `${wordsPerMinute(target.length, ms)} wpm` : 'Typo!');
  return typingWin(target, typed, ms);
}

async function mouse(rl: Interface): Promise<boolean> {
  await ask(rl, 'Press Enter to start. When the mouse appears, press Enter fast! ');
  let early = false;
  const tooSoon = () => (early = true);
  rl.on('line', tooSoon);
  console.log('Wait for it...');
  await new Promise((r) => setTimeout(r, 1500 + random(3000)));
  rl.off('line', tooSoon);
  if (early) {
    console.log('Too early. The mouse heard you.');
    return false;
  }
  const start = Date.now();
  await ask(rl, '<:3 )~~~~  NOW! ');
  const ms = Date.now() - start;
  console.log(`${ms} ms (need ${REACTION_LIMIT_MS} or less)`);
  return ms <= REACTION_LIMIT_MS;
}

export const GAMES = { guess, rps, typing, mouse };
export type GameName = keyof typeof GAMES;

/** Returns null if the player quit. */
export async function play(game: GameName): Promise<boolean | null> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  rl.on('SIGINT', () => rl.close());
  try {
    return await GAMES[game](rl);
  } catch (e) {
    if (e instanceof Quit) return null;
    throw e;
  } finally {
    rl.close();
  }
}
