import type { SqlDriver, SqlExecutor } from '@pf/core';

/** Serialize whole transactions and individual calls on one connection. */
export function serializeConnection(executor: SqlExecutor, closeConnection: () => Promise<void>): SqlDriver {
  let pending = Promise.resolve();
  let closing: Promise<void> | undefined;

  function enqueue<T>(work: () => Promise<T>): Promise<T> {
    const result = pending.then(work);
    pending = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  function run<T>(work: () => Promise<T>): Promise<T> {
    return closing === undefined ? enqueue(work) : Promise.reject(new Error('SQLite connection is closed'));
  }

  return {
    execute: (sql, params) => run(() => executor.execute(sql, params)),
    query: (sql, params) => run(() => executor.query(sql, params)),
    executeScript: (sql) => run(() => executor.executeScript(sql)),
    transaction: (work, options) =>
      run(async () => {
        const before = options?.fullSync
          ? (await executor.query<{ synchronous: number }>('PRAGMA synchronous'))[0]?.synchronous
          : undefined;
        if (before !== undefined) await executor.executeScript('PRAGMA synchronous = FULL');
        try {
          await executor.executeScript('BEGIN IMMEDIATE');
          try {
            const result = await runTransactionWork(executor, work);
            await executor.executeScript('COMMIT');
            return result;
          } catch (error) {
            try {
              await executor.executeScript('ROLLBACK');
            } catch (rollbackError) {
              // SQLite can roll back automatically on I/O and disk-full errors.
              if (!(rollbackError instanceof Error) || !rollbackError.message.includes('no transaction is active')) {
                throw new AggregateError([error, rollbackError], 'SQLite transaction and rollback failed', {
                  cause: rollbackError,
                });
              }
            }
            throw error;
          }
        } finally {
          if (before !== undefined) await executor.executeScript(`PRAGMA synchronous = ${String(before)}`);
        }
      }),
    close() {
      closing ??= enqueue(closeConnection);
      return closing;
    },
  };
}

async function runTransactionWork<T>(executor: SqlExecutor, work: (tx: SqlExecutor) => Promise<T>): Promise<T> {
  let accepting = true;
  let pending = Promise.resolve();
  let failure: { reason: unknown } | undefined;

  function enqueue<Result>(operation: () => Promise<Result>): Promise<Result> {
    if (!accepting) return Promise.reject(new Error('SQLite transaction has ended'));
    const result = pending.then(() => {
      if (failure !== undefined) throw failure.reason;
      return operation();
    });
    pending = result.then(
      () => undefined,
      (reason: unknown) => {
        failure ??= { reason };
      },
    );
    return result;
  }

  let result: T;
  try {
    result = await work({
      execute: (sql, params) => enqueue(() => executor.execute(sql, params)),
      query: (sql, params) => enqueue(() => executor.query(sql, params)),
      executeScript: (sql) => enqueue(() => executor.executeScript(sql)),
    });
  } catch (reason) {
    failure ??= { reason };
    throw reason;
  } finally {
    accepting = false;
    await pending;
  }
  if (failure !== undefined) throw failure.reason;
  return result;
}
