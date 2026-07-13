import { classifySession } from '../lib/classifier';
import { EVAL_CASES } from './fixtures';
import { STATE_LABELS } from '../lib/types';

function main() {
  let correct = 0;
  const rows: string[] = [];

  for (const { session, expectedState, note } of EVAL_CASES) {
    const result = classifySession(session);
    const pass = result.state === expectedState;
    if (pass) correct++;

    rows.push(
      [
        pass ? 'PASS' : 'FAIL',
        session.label.padEnd(30),
        `expected=${STATE_LABELS[expectedState]}`.padEnd(28),
        `got=${STATE_LABELS[result.state]}`.padEnd(24),
        `conf=${(result.confidence * 100).toFixed(0)}%`,
        `(${note})`,
      ].join('  ')
    );
  }

  console.log(rows.join('\n'));
  console.log(`\n${correct}/${EVAL_CASES.length} passed (${((correct / EVAL_CASES.length) * 100).toFixed(0)}%)`);

  if (correct !== EVAL_CASES.length) {
    process.exitCode = 1;
  }
}

main();
