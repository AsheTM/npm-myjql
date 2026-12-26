
MyJQL
=============

A library to simplify the usage of the `mysql2` module by chaining methods to build a query and then run it. Values are sent as bound `?` placeholders.

Upgrading from 1.x or 2.x? Read the [migration guide](MIGRATION.md).

We provide the CRUD utils functions: `SELECT`, `INSERT`, `UPDATE` and `DELETE`.



Installation
------------

Requires Node `^20.19.0 || >=22.12.0`. The package is ESM; `require('myjql')` works too.

```bash
$ npm install --save myjql
```



Usage
-----------------

```javascript
...
import { connect, close, Query } from 'myjql';
// or: const { connect, close, Query } = require('myjql');
...
```


### Connecting to MySQL Database


```javascript
...
connect({          // Return object same as `createConnection` 
                    // of the module `mysql2`
                    // You can work with it as you work with `mysql2`
                    // Same as `createConnection`
        "host"      :   "localhost", 
        "user"      :   "root", 
        "password"  :   "root", 
        "database"  :   "randomDB"
    });

// Or a pool, for a server with many requests at once
connect({ host: 'localhost', user: 'root', password: 'root', database: 'randomDB', connectionLimit: 10 },
    { pool: true });

// Skip the extra COUNT query of every exec()
connect(config, { count: false });

// When the app stops
await close();
...
```


### SELECT Query


```javascript
...
let selectFromQuery = Query
    .select('colA, colB')       // String of cols with `,` between each col
 // .select(['colA', 'colB'])   // Or an Array that contains different cols
    .from('tableA')             // Table as string (Only string is supported)
    .where()
        .attr('age')
            .gte(25)
//  .where()
//      .attr('age')
//          .gt(25)
//  .where()
//      .attr('age')
//          .lte(25)
//  .where()
//      .attr('age')
//          .lt(25)
//  .where()
//      .attr('age')
//          .equals(25)
    .and()
        .attr('name')
            .like('%somename')
    .and()
        .attr("something")
            .eq()               // If nothing given, it replace it by '?'
    .exec(["18"]);              // Data given in order to replace the '?' value
                                // in the same order of the 'attr'
...
```


### INSERT Query


```javascript
...
let insertIntoQuery = Query
    .insert('tableA')                   // Table as string (Only string is supported)
        .cols('colA, colB, colC')       // String of cols with `,` between each col
//      .cols(['colA', 'colB', 'colC']) // Or an Array that contains different cols
        .values(                        // One array per row,
            ['Value1', 'Something', 25],    // each value is bound to a '?'
            ['Value2', 'Something', 25],
            ['Value3', 'Something', 25]
        )
//      .values()                       // No row: one '?' per col,
        .exec();                        // filled by exec([...])
...
```


### UPDATE Query


```javascript
...
let updateQuery = Query
    .update('tableA')                           // Table as string (Only string is supported)
        .set('onlyOneColName', 'theNewValue')   // Set the col and its value
                                                // Without a 2nd arg, the value is '?'
//      .set({                                  // If a lot values must be changed,
//          colA: 'NewValue',                   // give an object of cols and values
//          colB: 25,
//          colC: true
//      })
//      .set('colA', 'NewValue')                // Or chain set() calls,
//          .set('colB', 25)                    // before where()
        .where()                                // You can also chain it with where
            .attr('colId')
                .eq(25)
        .exec();
...
```


### DELETE Query


```javascript
...
let deleteFromQuery = Query
    .delete('tableName')                        // Table as string (Only string is supported)
    .where()
        .attr('idColumn')
            .eq(20)
    .exec();
// Or
deleteFromQuery = Query
    .delete()
        .from('tableName')
    .where()
        .attr('idColumn')
            .eq(20)
    .exec();
...
```


### From Query To String


```javascript
...
// If you want to get the query string
let query = Query
    .select("*")
        .from("tableName");
query.toString();   // 'SELECT * FROM `tableName`' (values inline, for debugging)

Query.select('*').from('t').where().attr('a').eq('x').toSQL();
// { sql: 'SELECT * FROM `t` WHERE `a` = ?', values: ['x'] }
...
```


### Create an Query Object from my own query String


```javascript
...
// If you have your own query string
let ownQuery = Query.of("...");
```



Using with Express
-----------------------------------

myjql runs on the server only: `connect()` throws in a browser page or a web worker, so database credentials never reach the client. Create one pool when the app starts, and close it when the app stops.

```typescript
import express from 'express';
import { close, connect, Query } from 'myjql';

interface User { id: number, name: string }

connect({
    host:            process.env.DB_HOST,
    user:            process.env.DB_USER,
    password:        process.env.DB_PASSWORD,
    database:        process.env.DB_NAME,
    connectionLimit: 10
}, { pool: true });

const app = express();

// GET /users?page=2 → 20 users per page, with the total for the pager
app.get('/users', async (req, res, next) => {
    try {
        const page = Number(req.query.page) || 1;
        const { data, count } = await Query.select(['id', 'name']).from('users')
            .sortAsc('name')
            .limit({ page, size: 20 })
            .exec<User[]>();
        res.json({ users: data, total: count });
    } catch(error) {
        next(error);
    }
});

// GET /users/42 → the value is sent as a bound `?`, never pasted into the SQL
app.get('/users/:id', async (req, res, next) => {
    try {
        const { data } = await Query.select('*').from('users')
            .where().attr('id').eq(Number(req.params.id))
            .exec<User[]>([], { count: false });
        data.length ? res.json(data[0]) : res.sendStatus(404);
    } catch(error) {
        next(error);
    }
});

const server = app.listen(3000);

process.on('SIGTERM', () => server.close(() => close()));
```



TypeScript
-----------------------------------

The package ships its types: nothing to install. `exec<Data>()` types what MySQL returns.

```typescript
import { connect, Query, type Result } from 'myjql';
import type { ResultSetHeader } from 'mysql2';

interface User { id: number, name: string }

const users: Result<User[]> = await Query.select('*').from('users').exec<User[]>();
users.data[0].name;     // string

const inserted = await Query.insert('users').cols('name').values(['Ana']).exec<ResultSetHeader>();
inserted.data.insertId; // number
```

`connect(config)` returns a mysql2 `Connection`, and `connect(config, { pool: true })` a `Pool`.

Exported types: `Result`, `ExecOptions`, `ConnectOptions`, `Order`, `Select`, `Insert`, `Update`, `Delete`, `Where`, `Statement`.



API reference
-----------------------------------

### Connection

| Method | Description |
|---|---|
| `connect(config, options?)` | Connects with `mysql2.createConnection(config)`, or `mysql2.createPool(config)` with `{ pool: true }`, and returns it. `{ count: false }` skips the COUNT query of every `exec()`. |
| `close()` | Ends the connection or the pool. Returns a `Promise`. |

### Starting a query

| Method | Returns | Description |
|---|---|---|
| `Query.select(cols = '*')` | `Select` | `cols`: a comma-separated string or an array. |
| `Query.insert(table)` | `Insert` | |
| `Query.update(table)` | `Update` | |
| `Query.delete(table?)` | `Query` or `Delete` | Without `table`, call `.from(table)`. |
| `Query.of(sql)` | `Query` | Wraps your own SQL string. |

### Builders

| Method | On | Returns | Description |
|---|---|---|---|
| `.from(table)` | `Select`, `Delete` | `Query` | Sets the table. |
| `.cols(columns)` | `Insert` | `Insert` | A comma-separated string or an array. |
| `.values(...rows)` | `Insert` | `Query` | One array per row; each value is bound to a `?`. No rows: one `?` per column. |
| `.set(col, val?)` / `.set({ col: val })` | `Update` | `Query` | Each value is bound to a `?`. No `val`: an empty `?`. |
| `.set(...)` again | `Query` (UPDATE) | `Query` | Adds more columns, before `.where()`. Throws on other queries. |

### Query

| Method | Returns | Description |
|---|---|---|
| `.where()` | `Where` | Starts the WHERE clause. |
| `.and()` | `Where` | Adds `AND`. |
| `.limit({ page, size })` | `Query` | Pages start at 1. |
| `.sort(col, order = 'ASC')` | `Query` | `order`: `'ASC'`, `'DESC'` or `{ sort }`. Anything else throws. |
| `.sortAsc(col)` / `.sortDesc(col)` | `Query` | `col`: a string or an array. |
| `.toSQL(values?)` | `{ sql, values }` | The SQL with `?` placeholders and the values to bind. `values` fill the empty `?` in order. |
| `.toString()` | `string` | The SQL with the values escaped inline, for debugging. |
| `.exec(values?, options?)` | `Promise` | Runs the query. `values` fill the empty `?` placeholders in order. `{ count: false }` skips the COUNT query; `{ count: true }` forces it. |

### Conditions

`.where().attr(col)` returns a comparison. Each comparison returns the `Query`. Without a value, it outputs a `?` placeholder.

| Method | SQL |
|---|---|
| `.eq(val)` / `.equals(val)` | `= val` |
| `.gt(val)` / `.gte(val)` | `> val` / `>= val` |
| `.lt(val)` / `.lte(val)` | `< val` / `<= val` |
| `.like(val)` | `LIKE val` |

### Result of `exec()`

| Field | Description |
|---|---|
| `data` | What MySQL returned: the rows for SELECT, a result object for INSERT, UPDATE and DELETE. |
| `length` | The number of rows in `data`. `null` for other queries than SELECT. |
| `count` | The number of rows that match the query, WHERE included, without its LIMIT. `null` with `count: false`, and for other queries than SELECT. |
| `page` | The page from `limit()`, starting at 0. `0` without `limit()`. |
| `size` | The page size from `limit()`, or `null`. |
| `sort` | The sort order: `'ASC'` or `'DESC'`. |

The promise rejects with the MySQL error.





Security issues
-----------------------------------



Security issues should be reported through GitHub by opening a GitHub issue 
simply asking or by emailing the module's author/contributors.

An ideal report would include a clear indication of what the security issue is
and how it would be exploited.



Contributing
-----------------------------------



This project welcomes contributions from the community. Contributions are
accepted using GitHub pull requests. If you're not familiar with making
GitHub pull requests, please refer to the
[GitHub documentation "Creating a pull request"](https://help.github.com/articles/creating-a-pull-request/).
