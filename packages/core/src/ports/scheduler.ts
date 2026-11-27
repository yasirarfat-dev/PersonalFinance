/** Background jobs without a network constraint (D-022, R-06). Device adapter: pf-native WorkManager. */
export type JobName = 'backup' | 'health-check';

export interface JobConstraints {
  readonly batteryNotLow: boolean;
  readonly storageNotLow: boolean;
}

export interface Scheduler {
  schedulePeriodic(job: JobName, intervalHours: number, constraints: JobConstraints): Promise<void>;
  enqueueOnce(job: JobName, delayMs: number, constraints: JobConstraints): Promise<void>;
  cancel(job: JobName): Promise<void>;
}
