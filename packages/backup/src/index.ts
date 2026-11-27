/**
 * @pf/backup: the backup container (data-formats.md § Backup file): manifest, zip (fflate), age envelope (R-02), verification.
 * Runs on device and in Node (the recovery CLI, D-020). Implements @pf/core ports; never imports UI.
 * Owner features: F-BAK-01…05, F-IO-02. Never change the byte format without bumping BACKUP_FORMAT_VERSION and keeping old readers.
 */
export const BACKUP_FORMAT_VERSION = 1;

/** Working file prefix (A-02); readers match backups by manifest, never by name. */
export const BACKUP_FILE_PREFIX = 'PersonalFinance-backup-';
