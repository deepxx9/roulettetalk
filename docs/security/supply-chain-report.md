# Supply Chain Risk Report — `roulettetalk`

**Scanned:** `.`  
**Commit:** `68a72235f638`  
**Manifests read:** `package.json`, `package-lock.json`  
**Scanned at:** 2026-11-29T11:43:02+00:00  
**Direct dependencies:** 23 (npm 23)

## Summary

- Advisory status was established for 0 of 23 dependencies; the rest could not be checked.
- 555 transitive packages were resolved but **could not be checked**: OSV was unreachable.
- 6 of 23 dependencies carry at least one finding, 2 of which reach production.
- Weakest coverage: **Known advisories**, established for 0 of 23; the Coverage section lists every criterion.

## Production dependencies

14 dependencies are declared as runtime dependencies and ship in the built artifact. Advisory status is given for every one, clean or not.

| Dependency | Version | Advisories | Other findings |
|---|---|---|---|
| `@fontsource-variable/nunito` | 5.3.0 | not established — OSV did not answer for this package | — |
| `@fontsource/bagel-fat-one` | 5.3.0 | not established — OSV did not answer for this package | — |
| `@fontsource/noto-sans-gurmukhi` | 5.3.0 | not established — OSV did not answer for this package | — |
| `@huggingface/transformers` | 4.3.2 | not established — OSV did not answer for this package | — |
| `@react-three/drei` | 10.7.9 | not established — OSV did not answer for this package | — |
| `@react-three/fiber` | 9.8.2 | not established — OSV did not answer for this package | — |
| `@supabase/supabase-js` | 2.119.0 | not established — OSV did not answer for this package | — |
| `gsap` | 3.15.1 | not established — OSV did not answer for this package | Publisher concentration |
| `howler` | 2.2.4 | not established — OSV did not answer for this package | Publisher concentration |
| `pixi.js` | 8.23.0 | not established — OSV did not answer for this package | — |
| `react` | 19.1.10 | not established — OSV did not answer for this package | — |
| `react-dom` | 19.1.10 | not established — OSV did not answer for this package | — |
| `three` | 0.187.0 | not established — OSV did not answer for this package | — |
| `zustand` | 5.1.0 | not established — OSV did not answer for this package | — |

## Findings

### Reaches production

| Dependency | Version | Weekly downloads | Findings |
|---|---|---|---|
| `gsap` | 3.15.1 | — | single human publisher (greensock) of 1 listed |
| `howler` | 2.2.4 | — | single human publisher (goldfire) of 1 listed |

### Build-time only

Declared as development dependencies. A compromise here reaches build and CI hosts rather than users of the shipped artifact.

| Dependency | Version | Weekly downloads | Findings |
|---|---|---|---|
| `@types/howler` | 2.2.13 | — | single human publisher (types) of 1 listed |
| `@types/react` | 19.3.0 | — | single human publisher (types) of 1 listed |
| `@types/react-dom` | 19.3.0 | — | single human publisher (types) of 1 listed |
| `@types/three` | 0.187.0 | — | single human publisher (types) of 1 listed |

## Upstream repository and CI hygiene — OpenSSF Scorecard

These criteria describe each dependency's own repository, not the audited
project. Remediation, where any exists, is upstream.

No criterion in this tier was assessable for any dependency.

## Transitive advisories

555 packages beyond the direct set are resolved by `package-lock.json`, but none was checked: OSV was unreachable.

## Informational

Measured, not flagged.

- **Publish provenance**: 13 of 23 publish with build provenance.
  Without: `@huggingface/transformers`, `@react-three/fiber`, `@types/howler`, `@types/react`, `@types/react-dom`, `@types/three`, `gsap`, `howler`, `three`, `typescript`
- **Security policy published**: not determinable for any dependency in this project.
- **Download volume**: not determinable for any dependency in this project.

## Coverage

What was and was not measured, per criterion.

| Criterion | Tier | Assessed | Flagged | Not assessable |
|---|---|---|---|---|
| Known advisories | A | 0/23 | 0 | 23 |
| Deprecated or yanked | A | 23/23 | 0 | 0 |
| Repository archived | A | 0/23 | 0 | 23 |
| Maintenance activity | A | 0/23 | 0 | 23 |
| Publisher concentration | B | 10/23 | 6 | 13 |
| Install-time script execution | B | 23/23 | 0 | 0 |
| Dangerous CI workflow | scorecard | 0/23 | 0 | 23 |
| CI token permissions | scorecard | 0/23 | 0 | 23 |
| Checked-in binaries | scorecard | 0/23 | 0 | 23 |
| Changes reviewed by a second person | scorecard | 0/23 | 0 | 23 |
| Publish provenance | info | 23/23 | 0 | 0 |
| Security policy published | info | 0/23 | 0 | 23 |
| Download volume | info | 0/23 | 0 | 23 |

## Not assessable

**Known advisories**

- 23 dependencies — OSV did not answer for this package: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

**Repository archived**

- 23 dependencies — the GitHub API did not answer: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

**Checked-in binaries**

- 23 dependencies — the GitHub API did not answer: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

**Changes reviewed by a second person**

- 23 dependencies — the GitHub API did not answer: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

**Dangerous CI workflow**

- 23 dependencies — the GitHub API did not answer: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

**Download volume**

- 23 dependencies — the npm download API did not answer: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

**Publisher concentration**

- 13 dependencies — publishes from CI with provenance, so the effective publisher set is whoever can merge to the release branch — not externally observable: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@react-three/drei`, `@supabase/supabase-js`, `@vitejs/plugin-react` and 7 more

**Security policy published**

- 23 dependencies — the GitHub API did not answer: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

**Maintenance activity**

- 23 dependencies — the GitHub API did not answer: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

**CI token permissions**

- 23 dependencies — the GitHub API did not answer: `@fontsource-variable/nunito`, `@fontsource/bagel-fat-one`, `@fontsource/noto-sans-gurmukhi`, `@huggingface/transformers`, `@react-three/drei`, `@react-three/fiber` and 17 more

## Method and caveats

- OSV was unreachable (request failed: <urlopen error Tunnel connection failed: 403 Forbidden (agent proxy: no rule or network setting allows this host)>); advisory coverage is zero.
- OSV was unreachable for the transitive sweep (request failed: <urlopen error Tunnel connection failed: 403 Forbidden (agent proxy: no rule or network setting allows this host)>); transitive advisory coverage is zero.
- Repository-level criteria (archived, maintenance activity, security policy, and the Scorecard checks) describe the source repository rather than the package. 23 dependencies resolve to 17 distinct repositories, so one repository can appear as several findings. Shared: github.com/DefinitelyTyped/DefinitelyTyped, github.com/fontsource/font-files, github.com/react/react
- Optional tooling detected: npm. Not installed, so not used: bundler-audit, cargo-audit, osv-scanner, pip-audit.
- Direct dependencies only. Advisories attach to the package that ships the affected code, so an umbrella package can look clean while its components are not — rails 5.0.0 reports 0 advisories where actionpack 5.0.0 reports 10. Transitive dependencies were not examined: OSV was unreachable.
- HTTP sources: 23 fetched, 23 served from cache (oldest 0.0h old), 0 refetched as stale, 0 unavailable offline, 48 errors.

---

## Addendum (analysis, not collector output)

**Advisory coverage.** The collector could not reach OSV from the build sandbox, so advisory
status above is not established. As a substitute, `npm audit` (GitHub Advisory Database via the
npm registry) was run against the same lockfile on 2026-11-29. It reported 4 moderate, 0 high
and 0 critical advisories. All 4 sit in one build-time chain: `vite-plugin-pwa` 2.0.0 →
`workbox-build` → `glob` → `minimatch` (ReDoS via glob patterns; glob AbortSignal bypass). The
inputs to those globs are the project's own build configuration, not user data, and the
packages do not ship in the built artifact. npm's suggested fix is a downgrade to
`vite-plugin-pwa` 1.1.0, a major version back; the recommended action is to stay on 2.0.0 and
take the upstream `workbox-build` patch when it is published. No production dependency has a
reported advisory in that database.

**Publisher concentration.** `gsap` and `howler` each have a single npm publisher and no build
provenance. Both are pinned to exact versions (`save-exact=true`) and the lockfile records
integrity hashes, so a new malicious release would not be picked up without a deliberate
version change. `howler` 2.2.4 dates from 2023-09; it is small and stable, and the audio layer
is isolated behind `src/audio/engine.ts`, so replacing it with Web Audio would touch one file.

**Install scripts.** `.npmrc` sets `ignore-scripts=true`. The build succeeds without any
install script; the collector found no dependency that requires one.

**Runtime third-party code.** Transformers.js loaded the ONNX runtime from jsDelivr by
default. It is now served from the app's own origin (`src/speech/whisper.worker.ts`). The only
third-party host contacted at runtime is `huggingface.co` (and its CDN), for Whisper model
weights, fetched once and cached.

**Version age policy.** Every direct dependency was pinned to the newest release that was at
least two weeks old at install time (2026-11-29). `onnxruntime-web` is the exception: it is a
transitive dependency that Transformers.js pins to a dated dev build, and it is worth re-checking
on the next upgrade.
