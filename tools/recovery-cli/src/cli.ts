import { parseArgs } from 'node:util';

import { BACKUP_FORMAT_VERSION } from '@pf/backup';

export interface CliIo {
  readonly out: (line: string) => void;
  readonly err: (line: string) => void;
}

const USAGE = [
  'pf-recover: read a PersonalFinance backup without the app (docs/data-formats.md § Read your data without this app).',
  '',
  'Usage:',
  '  pf-recover export <backup-file> --format csv|jsonl|sqlite --out <dir>   (F-IO-02, not implemented yet)',
  '  pf-recover --version',
  '',
  `Reads backup format_version 1..${String(BACKUP_FORMAT_VERSION)}. You will be asked for the Recovery Key; it is never logged.`,
].join('\n');

/** Entry point kept free of process globals so it is testable. Returns the process exit code. */
export function run(argv: readonly string[], io: CliIo): number {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    strict: false,
    options: { version: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  });

  if (values.version === true) {
    io.out(`pf-recover 0.0.0 (backup format ${String(BACKUP_FORMAT_VERSION)})`);
    return 0;
  }
  if (positionals.length === 0 || values.help === true) {
    io.out(USAGE);
    return 0;
  }
  io.err(`Command "${positionals[0] ?? ''}" is not implemented yet (F-IO-02).`);
  return 2;
}
