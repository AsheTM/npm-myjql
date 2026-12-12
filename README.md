
MyJQL
=============

A library to simplify the usage of `mysql` module by chainning differents methods to construct a query and then execute it.

We provide the CRUD utils functions: `SELECT`, `INSERT`, `UPDATE` and `DELETE`.



Installation
------------

To use with node:

```bash
$ npm install --save myjql
```



Usage
-----------------

```javascript
...
const myjql = require('myjql');
...
```


### Connecting to MySQL Database


```javascript
...
myjql.connect({    // Return object same as `createConnection` 
                    // of the module `mysql`
                    // You can work with as you are working `mysql`
                    // Same as `createConnection`
        "host"      :   "localhost", 
        "user"      :   "root", 
        "password"  :   "root", 
        "database"  :   "randomDB"
    });

// Or a pool, for a server with many requests at once
myjql.connect({ host: 'localhost', user: 'root', password: 'root', database: 'randomDB', connectionLimit: 10 },
    { pool: true });

// Skip the extra COUNT query of every exec()
myjql.connect(config, { count: false });

// When the app stops
await myjql.close();
...
```


### SELECT Query


```javascript
...
let selectFromQuery = myjql.Query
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
let insertIntoQuery = myjql.Query
    .insert('tableA')                   // Table as string (Only string is supported)
        .cols('colA, colB, colC')       // String of cols with `,` between each col
//      .cols(['colA', 'colB', 'colC']) // Or an Array that contains different cols
        .values(                        // One array per row,
            ['Value1', 'Something', 25],    // each value is escaped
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
let updateQuery = myjql.Query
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
let deleteFromQuery = myjql.Query
    .delete('tableName')                        // Table as string (Only string is supported)
    .where()
        .attr('idColumn')
            .eq(20)
    .exec();
// Or
deleteFromQuery = myjql.Query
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
let query = myjql.Query
    .select("*")
        .from("tableName");
query.toString();   // 'SELECT * FROM `tableName`'
...
```


### Create an Query Object from my own query String


```javascript
...
// If you have your own query string
let ownQuery = myjql.Query.of("...");
```



API reference
-----------------------------------

### Connection

| Method | Description |
|---|---|
| `connect(config, options?)` | Connects with `mysql.createConnection(config)`, or `mysql.createPool(config)` with `{ pool: true }`, and returns it. `{ count: false }` skips the COUNT query of every `exec()`. Also the default export. |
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
| `.values(...rows)` | `Insert` | `Query` | One array per row; each value is escaped. No rows: one `?` per column. |
| `.set(col, val?)` / `.set({ col: val })` | `Update` | `Query` | Each value is escaped. No `val`: `?`. |
| `.set(...)` again | `Query` (UPDATE) | `Query` | Adds more columns, before `.where()`. Throws on other queries. |

### Query

| Method | Returns | Description |
|---|---|---|
| `.where()` | `Where` | Starts the WHERE clause. |
| `.and()` | `Where` | Adds `AND`. |
| `.limit(size, page)` / `.limit({ size, page })` | `Query` | Pages start at 1. |
| `.sort(col, order = 'ASC')` | `Query` | `order`: `'ASC'`, `'DESC'` or `{ sort }`. Anything else throws. |
| `.sortAsc(col)` / `.sortDesc(col)` | `Query` | `col`: a string or an array. |
| `.toString()` | `string` | The SQL. |
| `.exec(values?, options?)` | `Promise` | Runs the query. `values` fill the `?` placeholders in order. `{ count: false }` skips the COUNT query; `{ count: true }` forces it. |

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
| `__length__` | The number of rows in `data`. `null` for other queries than SELECT. |
| `__count__` | The number of rows in the whole table, without the WHERE clause. `null` with `count: false`, and for other queries than SELECT. |
| `__page__` | The page from `limit()`, starting at 0. `0` without `limit()`. |
| `__size__` | The page size from `limit()`, or `null`. |
| `__sort__` | The sort order: `'ASC'` or `'DESC'`. |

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
