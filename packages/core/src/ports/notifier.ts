/** Local reminders only (M2, R-13). No push, FCM or Play Services. */
export interface Notifier {
  schedule(id: string, atEpochMs: number, title: string, body: string): Promise<void>;
  cancel(id: string): Promise<void>;
}
