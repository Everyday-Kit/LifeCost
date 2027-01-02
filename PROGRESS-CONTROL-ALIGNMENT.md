# Control palette alignment

- Base: f7a1bea47e30ae31d1fd3dc6382388e2a0010293
- Implemented: shared control palette, filled button states, divided select arrows, popup styling, locale-aware calendar order and year labels. No product or date arithmetic changes.
- Verification: run 53246429753 passed typecheck, all 13 unit tests, build, resource verification and shell smoke; sample smoke failed on a hardcoded old focus color at tests/sample.py:66. Pages was skipped. Follow-up updates sample and gallery focus assertions to resolve the semantic token and check the correct ring geometry; palette unit tests independently pin exact light/dark values. Test-only change, no VERSION increment. New CI and full gallery results pending; real iOS and high-contrast mode still require verification.
- Default borders match TimeAtlas and intentionally fall below 3:1. Higher-contrast preference retains the previous boundary colors; preserve danger and focus behavior.

- Security follow-up: 270102-011 CI installed dependencies, then stopped on esbuild 0.27.7 (one low finding; critical finding resolved). Updated esbuild and 26 optional platform packages to 0.28.1 in 270102-012; maintain full npm audit gate. Await actual CI results before retiring this log.

- Follow-up verification on 270102-017 completed. See [UI acceptance](UI-REPORT.md) for full browser, contrast, dependency, build and live release results. Physical iOS verification remains separate.
