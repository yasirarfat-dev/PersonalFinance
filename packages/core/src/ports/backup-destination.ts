/**
 * A place backups are written to, outside the app (D-011). R1 adapter: a persisted SAF tree via pf-native (R-03).
 * New destinations are registry entries (architecture.md § Extension points), never `if (kind === …)` branches.
 */
export interface BackupFileInfo {
  readonly name: string;
  readonly sizeBytes: number;
  readonly modifiedAt: number;
}

export interface BackupDestination {
  readonly kind: string;
  isAvailable(): Promise<boolean>;
  list(): Promise<readonly BackupFileInfo[]>;
  /** Writes via a `.partial` name and renames on completion, so a torn write is never mistaken for a backup (G-REC-02). */
  write(name: string, chunks: AsyncIterable<Uint8Array>): Promise<void>;
  read(name: string): AsyncIterable<Uint8Array>;
  remove(name: string): Promise<void>;
}
