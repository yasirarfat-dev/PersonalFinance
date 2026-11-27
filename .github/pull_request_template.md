## Summary

## Verification

- [ ] Reference feature and gate IDs. Update the implementation and verification states in `docs/features.md` and link verification evidence.
- [ ] Tests added or updated; ACs traced in test names
- [ ] `pnpm check` green (typecheck, lint, depcruise, tests, i18n coverage, licence audit)
- [ ] Put user-visible strings in catalogs and check new screens in the pseudo-locale.
- [ ] Accessibility: roles, labels, 48 dp, 200% font checked on new screens
- [ ] Include a migration and G-MIG fixture for schema changes. For backup format changes, bump `format_version` and retain the older readers.
- [ ] No new permission (or decision entry plus G-PRIV allowlist update)
- [ ] New dependency → licence and maintenance noted (tech-stack.md policy)
- [ ] `docs/now.md` and the implementation log updated
