# Notes on Kommit

What is specific to this app. The rules that all our forks share are in
[AGENTS.md](AGENTS.md).

- **Upstream:** [rosano/kommit](https://github.com/rosano/kommit), default
  branch `master`
- **Live site:** none yet. Read [REDISTRIBUTION.md](REDISTRIBUTION.md) before
  you publish one. A published site also needs `/atomic-sdk/`, built as in
  Webmarks' `pages.yml`, and real values for some entries of
  `.env-sample`: those with `XXXXX`, the example decks (`KOM_VITRINE_…_URL`,
  which now point to Rosano's site) and the empty `KOM_VITRINE_INFINITE_URL`
  video.

## Install

Use Node.js 22. One OLSK package downloads browsers when it is installed, which
fails in places that block that, so its scripts are skipped here:

```
npm ci --ignore-scripts
cp -n .env-sample .env
npm run postinstall
```

## Checks

- `npm test -- --ci`: logic tests
- `npm run build && npm run export`: writes the site to `dist/`
- `npm ci --prefix acceptance && npm --prefix acceptance test`: browser tests
  on `dist/`. `stub.spec.cjs` replaces rs.js with
  [acceptance/rs-stub](acceptance/rs-stub/README.md), and `real.spec.cjs` uses
  the real one with a local storage server.
- `npx start-server-and-test start 3000 'olsk-spec-ui --ci match=open-review'`:
  upstream's interface tests, after a build with
  `OLSK_ROLLUP_SCAFFOLD_CI=true`. 33 of them also fail in the upstream version,
  so they do not run on GitHub.

## How cards are saved

Kommit saves through `zerodatawrap`, which gets our rs.js build from
`os-app/_shared/RSStorage`. That module also shows the storage chooser, in
place of upstream's address field. The format is upstream's: JSON documents in
`/kommit/kom_decks/<deck>/`, with recordings as files next to their card.

When two devices change the same thing, the version on the storage wins:

- **Cards and decks:** a notice (`os-app/_shared/RSReplaced`) says that another
  device's version is shown now, with "Use my version".
- **Answers:** the answers of both devices are put together, so there is no
  notice (`KOMReviewSpacingCombine`).

`RSStorage`, `RSReplaced` and `tools/static-export.js` are shared with our
Joybox fork. Make a change in both.
