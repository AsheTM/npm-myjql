# Migrating from myjql 1.x to 2.0

Upgrade to 1.4.0 first and run your app: each API that 2.0 removes prints a `DeprecationWarning` (`MYJQL_DEP001` to `MYJQL_DEP003`). Fix them, then upgrade:

```sh
npm install myjql@2
```

## 1. mysql2 replaces mysql

`connect()` now uses `mysql2.createConnection()` or `mysql2.createPool()`, and returns that object. The config options are the same for most apps. If you use the returned object directly, check the [mysql2 documentation](https://sidorares.github.io/node-mysql2/docs).

## 2. Import `connect` by name

```js
// 1.x
import connect from 'myjql';
// 2.0
import { connect } from 'myjql';
```

## 3. `limit()` takes an object

```js
// 1.x
Query.select('*').from('t').limit(10, 2);
// 2.0
Query.select('*').from('t').limit({ page: 2, size: 10 });
```

Any other argument throws.

## 4. Result fields without underscores

| 1.x | 2.0 |
|---|---|
| `__length__` | `length` |
| `__count__` | `count` |
| `__page__` | `page` |
| `__size__` | `size` |
| `__sort__` | `sort` |

## 5. `count` respects WHERE

`count` is the number of rows that match the query, WHERE included, without its LIMIT. In 1.x it was the number of rows in the whole table. Use it for "page X of Y".

## 6. Values are bound, not inlined

Values given to `eq()`, `like()`, `gt()`, `set()`, `values()` and the others are sent to MySQL as `?` placeholders with bound values.

- `toString()` still shows the values inline, for debugging.
- `toSQL()` is new: it returns `{ sql, values }`, the SQL that is sent.
- `exec(values)` still fills the empty `?` (from `eq()` with no value) in order.

```js
Query.select('*').from('t').where().attr('a').eq('x').toSQL();
// { sql: 'SELECT * FROM `t` WHERE `a` = ?', values: ['x'] }
```

## 7. LIMIT goes last

`limit()` can now be called before `sort()`: the LIMIT clause is always added at the end.
