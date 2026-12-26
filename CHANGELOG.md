# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [3.2.0] - 2026-12-26

### Added

- `connect()` throws `myjql: connect() runs on a server only; never send database credentials to the browser` in a browser page or a web worker. Query building and `toSQL()` still work there (#89).
- `@ashetm/platform` dependency (#89).
- README section "Using with Express" (#90).

## [3.1.0] - 2026-12-22

### Added

- TypeScript types for the whole API, built from a strict TypeScript source into `dist/` with `.d.ts` files (#84).
- `exec<Data>()` and `execute<Data>()` resolve with `Result<Data>`: `exec<User[]>()` types the rows (#84).
- Exported types: `Result`, `ExecOptions`, `ConnectOptions`, `Order`, `Select`, `Insert`, `Update`, `Delete`, `Where`, `Statement` (#84).
- `@ashetm/types` dependency, types only (#84).
- README section on TypeScript usage (#86).

### Changed

- The package is published from `dist/`, built on publish; `dist/` is not committed (#83, #84).
- The tests run on the built `dist/` (`pretest` builds it); `npm run typecheck` checks the public types with `test/types.test-d.ts`, also in CI (#85).

## [3.0.0] - 2026-12-20

### Changed

- **Breaking:** the package is plain ESM, published from `src/` without a build. `require('myjql')` still works through Node's `require()` of ESM (#78).
- **Breaking:** `exports` exposes only `myjql`; deep imports such as `myjql/lib/query.js` fail (#78).
- **Breaking:** Node `^20.19.0 || >=22.12.0` is required (#78).
- Tests run as ESM, with a check that `require('myjql')` works; CI runs on Node 20.19, 22.12 and 24, for `develop` and `master` (#79).
- `MIGRATION.md` has a 2.x to 3.0 section; the README shows the ESM import first (#80).

### Removed

- Babel, the `build` script and the committed `lib/` folder (#78).

## [2.0.0] - 2026-12-16

### Added

- `toSQL(values?)` returns `{ sql, values }`: the SQL with `?` placeholders and the values to bind (#72).
- `MIGRATION.md`: how to upgrade from 1.x; README updated for 2.0 (#75).

### Changed

- **Breaking:** `mysql2` replaces `mysql`; `connect()` returns a mysql2 connection or pool (#71).
- **Breaking:** values given to `eq()`, `like()`, `gt()`, `set()`, `values()` and the others are sent as bound `?` values, not as escaped SQL text. `toString()` still shows them inline (#72).
- `LIMIT` is always added last, so `limit()` can come before `sort()` (#72).

### Removed

- **Breaking:** the default export: use `import { connect } from 'myjql'` (#74).
- **Breaking:** `limit(size, page)`: use `limit({ page, size })`. Other arguments throw (#74).
- **Breaking:** the `__length__`, `__count__`, `__page__`, `__size__` and `__sort__` result fields: use `length`, `count`, `page`, `size` and `sort` (#74).

### Fixed

- **Breaking:** `count` is the number of rows that match the query, WHERE included, without its LIMIT. It was the number of rows in the whole table (#73).

## [1.4.0] - 2026-12-14

### Added

- The `exec()` result has `length`, `count`, `page`, `size` and `sort` fields (#66).
- README: examples with the named exports and the new fields, and a Deprecated section (#67).

### Deprecated

- The default export: use `import { connect } from 'myjql'`. It warns once with `MYJQL_DEP001` and is removed in v2.0.0 (#64).
- `limit(size, page)`: use `limit({ page, size })`. It warns once with `MYJQL_DEP002` and is removed in v2.0.0 (#65).
- The `__length__`, `__count__`, `__page__`, `__size__` and `__sort__` result fields: use the fields without underscores. They warn once with `MYJQL_DEP003` and are removed in v2.0.0 (#66).

## [1.3.0] - 2026-12-12

### Added

- `connect(config, { pool: true })` creates a pool with `mysql.createPool` (#58).
- `close()` ends the connection or the pool and returns a Promise (#59).
- `connect(config, { count: false })` and `exec(values, { count: false })` skip the COUNT query; `__count__` is then `null` (#60).
- README sections for the pool, `close()` and the count option; keyword `pool` (#61).

### Changed

- Only SELECT runs the COUNT query: for INSERT, UPDATE, DELETE and `Query.of()`, `__count__` and `__length__` are `null` (#60).

### Fixed

- `exec()` without a connection rejects with `myjql: call connect() first` instead of a `TypeError` (#60).
- `Query.of(sql).exec()` no longer fails on a COUNT query without a table (#60).

## [1.2.0] - 2026-12-11

### Removed

- The `lodash` dependency: plain JS checks with the same behaviour replace it. `mysql` is the only dependency left (#54).

### Changed

- The source is split from `build.js` into `src/` files (one per class or helper group) and built into `lib/`; `main` is `lib/index.js`. `require('myjql')` and the public API are unchanged; the deep path `require('myjql/index.js')` no longer exists (#55).

## [1.1.0] - 2026-12-10

### Added

- `set()` can be chained on an UPDATE query, before `where()`: `update('t').set('a', 1).set({ b: 2 })` (#51).

### Changed

- The package ships only `index.js`, the README, the CHANGELOG, the LICENSE and `package.json` (#47).
- `engines.node` is `>=20`, the versions the CI tests (#48).
- `LICENSE` file added (ISC) (#49).
- CI runs the tests on Node 20, 22 and 24, and checks that `index.js` is built from `build.js` (#50).

## [1.0.9] - 2026-12-09

### Changed

- JSDoc blocks are above their methods instead of inside the method bodies, so editors show them (#41).
- Typos fixed in comments, and the internal class `Statment` renamed to `Statement` (#42).
- JSDoc uses `@param {type} name` and `@returns {type}`, with the types of 1.0.8, and documents `connect()` and the static `of()`, `select()`, `insert()`, `update()` and `delete()` (#43).
- README has an API reference, with the fields of the `exec()` result (#44).

## [1.0.8] - 2026-12-07

### Security

- `values()` escapes every value with `mysql.escape`. It takes one array per row, `values(['a', 1], ['b', 2])`; with no argument it outputs one `?` per column. Rows given as raw SQL strings are no longer accepted (#34).

### Fixed

- `insert(table)` no longer throws for a table name (#32).
- `cols()` adds the columns to the `INSERT` query, from a string or an array (#33).
- `delete()` no longer throws, and outputs `DELETE FROM` instead of `DELETE` (#35).
- `set({ a: 1, b: 0 })` no longer throws and keeps `0`, `false` and `''` values. `set('a')` outputs a `?` placeholder instead of `'?'` (#36).
- `like()`, `gt()`, `gte()`, `lt()` and `lte()` with no argument output a `?` placeholder instead of throwing (#37).

## [1.0.7] - 2026-12-04

### Fixed

- `select(['a', 'b'])` keeps every column instead of dropping the first one (#24).
- `sort(['a', 'b'])` no longer adds a leading comma (#25).
- `sortDesc()` and `sort(col, 'DESC')` sort in descending order instead of ascending; any order other than `ASC` or `DESC` throws (#26).
- `eq()` with no argument outputs a `?` placeholder, filled by `exec(args)`, instead of throwing (#27).
- `select()`, `update()` and `delete()` set the operation on the new query instead of on the `Query` class (#28).

## [1.0.6] - 2026-12-02

### Security

- String values in `eq()`, `like()` and `set()` are escaped with `mysql.escape`, which closes an SQL injection (#16).
- String values in `gt()`, `gte()`, `lt()` and `lte()` are quoted and escaped instead of being pasted into the SQL (#17).
- Plain table and column names are escaped with `mysql.escapeId` (`a` becomes `` `a` ``, `t.a` becomes `` `t`.`a` ``). `*` and expressions such as `COUNT(*)` are kept as written (#18).
- `lodash` upgraded to `^4.18.1` and `mysql` to `^2.18.1`: `npm audit --omit=dev` reports no vulnerabilities (#19).

### Changed

- Lockfile refreshed with `npm audit fix`: the build tools have no known vulnerabilities. `index.js` is rebuilt with the newer Babel; the output is the same ES5 code (#20).
- Keywords `escape` and `sql-injection` added (#21).

## [1.0.5] - 2026-12-01

### Fixed

- The internal `query()` helper now sends the SQL through the connection instead of returning an unbound function (#8).
- `exec()` runs the query instead of throwing `query is not a function`, and no longer needs `regeneratorRuntime` (#9).
- `exec()` rejects with the MySQL error instead of throwing a `TypeError` after rejecting (#10).
- `require('myjql').connect` works as the README shows; the default export is kept (#11).
- `exec()` no longer prints each query with `console.log` (#12).

### Changed

- `package.json` has a description, repository, homepage and bugs links, updated keywords and the author email `contact@ashetm.com` (#13).
