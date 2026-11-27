/** App-private files and snapshots. Device adapter: expo-file-system; test adapter: a temp directory. */
export interface FileStore {
  exists(path: string): Promise<boolean>;
  read(path: string): Promise<Uint8Array>;
  write(path: string, data: Uint8Array): Promise<void>;
  remove(path: string): Promise<void>;
  list(directory: string): Promise<readonly string[]>;
}
