# F-PLAT-02 · Hosted CI verification

The first public `main` commit passed the `quality-and-android` job. It installed the frozen workspace, ran quality and licence checks,
built both release APKs, checked permitted permissions, generated the ABI size report and uploaded the APKs. The size step reports
G-PERF-06 separately. The existing split APKs remain above target. [GitHub Actions run](https://github.com/yasirarfat-dev/PersonalFinance/actions/runs/46031744054)

`gh run view 46031744054 --json status,conclusion,url,headSha,jobs` produced the [recorded job and step status](hosted-ci.json).
