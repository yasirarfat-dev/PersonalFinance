/**
 * SqlDriver: the only way core-side code reaches SQLite (architecture.md § Ports and adapters).
 * Adapters: expo-sqlite + SQLCipher on device, `node:sqlite` in tests (both live in @pf/db).
 * Contract suite: @pf/testkit (F-PLAT-05.AC5). Shape finalised by F-PLAT-05 / R-01 / R-11.
 */
export type SqlValue = string | number | bigint | Uint8Array | null;
export type SqlRow = Readonly<Record<string, SqlValue>>;

export interface SqlExecutor {
  execute(sql: string, params?: readonly SqlValue[]): Promise<{ readonly changes: number }>;
  query<Row extends SqlRow = SqlRow>(sql: string, params?: readonly SqlValue[]): Promise<readonly Row[]>;
  /** Execute trusted, unparameterized migration SQL on this connection. */
  executeScript(sql: string): Promise<void>;
}

export interface SqlTransactionOptions {
  readonly fullSync?: boolean;
}

export interface SqlDriver extends SqlExecutor {
  /** Use only the supplied executor inside `work`. Other driver calls wait until the transaction ends. */
  transaction<T>(work: (tx: SqlExecutor) => Promise<T>, options?: SqlTransactionOptions): Promise<T>;
  close(): Promise<void>;
}
