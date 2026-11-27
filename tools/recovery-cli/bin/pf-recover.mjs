#!/usr/bin/env node
// Development entry: Node 26 strips TypeScript types natively. A bundled build for releases arrives with F-IO-02.
import { run } from '../src/cli.ts';

process.exitCode = run(process.argv.slice(2), {
  out: (line) => process.stdout.write(`${line}\n`),
  err: (line) => process.stderr.write(`${line}\n`),
});
