const { test } = require('node:test');
const assert = require('node:assert/strict');
const mysql = require('mysql2');
const myjql = require('..');

const { Query } = myjql;

// Replaces mysql.createConnection (or createPool) with a fake whose query() answers from `respond`.
function fakeConnection(respond, options = {}) {
    const calls = [];
    const factory = options.pool ? 'createPool' : 'createConnection';
    const original = mysql[factory];
    mysql[factory] = () => ({
        query(sql, args, callback) {
            if (typeof args === 'function') {
                callback = args;
                args = undefined;
            }
            calls.push({ sql, args });
            setImmediate(() => respond(sql, args, callback));
        },
        end(callback) {
            calls.ended = true;
            setImmediate(() => callback(options.endError || null));
        }
    });
    myjql.connect({}, options);
    mysql[factory] = original;
    return calls;
}

test('select with a string of columns', () => {
    assert.equal(String(Query.select('a, b').from('t')), 'SELECT `a`, `b` FROM `t`');
});

test('select with where and and', () => {
    const query = Query.select('*').from('t')
        .where().attr('x').eq(1)
        .and().attr('y').like('%z');
    assert.equal(String(query), "SELECT * FROM `t` WHERE `x` = 1 AND `y` LIKE '%z'");
});

test('where with gt, gte, lt and lte', () => {
    assert.equal(String(Query.select('*').from('t').where().attr('a').gt(1)), 'SELECT * FROM `t` WHERE `a` > 1');
    assert.equal(String(Query.select('*').from('t').where().attr('a').gte(1)), 'SELECT * FROM `t` WHERE `a` >= 1');
    assert.equal(String(Query.select('*').from('t').where().attr('a').lt(1)), 'SELECT * FROM `t` WHERE `a` < 1');
    assert.equal(String(Query.select('*').from('t').where().attr('a').lte(1)), 'SELECT * FROM `t` WHERE `a` <= 1');
});

test('limit with size and page', () => {
    assert.equal(String(Query.select('*').from('t').limit({ page: 10, size: 2 })), 'SELECT * FROM `t` LIMIT 18,2');
});

test('sort ascending', () => {
    assert.equal(String(Query.select('*').from('t').sortAsc('a')), 'SELECT * FROM `t` ORDER BY `a` ASC');
});

test('update with one column', () => {
    assert.equal(String(Query.update('t').set('a', 'b')), "UPDATE `t` SET `a` = 'b'");
});

test('Query.of keeps the given string', () => {
    assert.equal(String(Query.of('SELECT 1')), 'SELECT 1');
});

test('exec sends the SQL and resolves with the rows and the count', async () => {
    const calls = fakeConnection((sql, args, callback) =>
        callback(null, sql.startsWith('SELECT COUNT') ? [{ __count__: 5 }] : [{ id: 1 }]));
    const result = await Query.select('*').from('t').exec();
    assert.deepEqual(calls[0], { sql: 'SELECT * FROM `t`', args: [] });
    const { data, length, count, page, size, sort } = result;
    assert.deepEqual({ data, length, count, page, size, sort }, {
        data: [{ id: 1 }],
        length: 1,
        count: 5,
        page: 0,
        size: null,
        sort: 'ASC'
    });
});

test('exec rejects with the MySQL error of the query', async () => {
    const error = new Error('ER_NO_SUCH_TABLE');
    fakeConnection((sql, args, callback) => callback(error));
    await assert.rejects(Query.select('*').from('t').exec(), error);
});

test('exec rejects with the MySQL error of the count', async () => {
    const error = new Error('ER_LOCK_WAIT_TIMEOUT');
    fakeConnection((sql, args, callback) =>
        sql.startsWith('SELECT COUNT') ? callback(error) : callback(null, []));
    await assert.rejects(Query.select('*').from('t').exec(), error);
});

test('connect is a named export; the default export warns once and connects', (t) => {
    assert.equal(typeof myjql.connect, 'function');
    assert.equal(typeof myjql.close, 'function');
    const warn = t.mock.method(process, 'emitWarning', () => {});
    const original = mysql.createConnection;
    mysql.createConnection = () => ({ end: () => {} });
    myjql.default({});
    myjql.default({});
    mysql.createConnection = original;
    assert.equal(warn.mock.callCount(), 1);
    assert.deepEqual(warn.mock.calls[0].arguments.slice(1), ['DeprecationWarning', 'MYJQL_DEP001']);
});

test('exec does not write to the console', async (t) => {
    const log = t.mock.method(console, 'log', () => {});
    fakeConnection((sql, args, callback) => callback(null, [{ __count__: 0 }]));
    await Query.select('*').from('t').exec();
    assert.equal(log.mock.callCount(), 0);
});

test('eq, like and set escape string values', () => {
    const evil = "x' OR '1'='1";
    assert.equal(String(Query.select('*').from('t').where().attr('a').eq(evil)),
        "SELECT * FROM `t` WHERE `a` = 'x\\' OR \\'1\\'=\\'1'");
    assert.equal(String(Query.select('*').from('t').where().attr('a').like(evil)),
        "SELECT * FROM `t` WHERE `a` LIKE 'x\\' OR \\'1\\'=\\'1'");
    assert.equal(String(Query.update('t').set('a', evil)),
        "UPDATE `t` SET `a` = 'x\\' OR \\'1\\'=\\'1'");
});

test('gt, gte, lt and lte quote and escape strings', () => {
    assert.equal(String(Query.select('*').from('t').where().attr('a').gt('0 OR 1=1')),
        "SELECT * FROM `t` WHERE `a` > '0 OR 1=1'");
    assert.equal(String(Query.select('*').from('t').where().attr('a').lte("1' --")),
        "SELECT * FROM `t` WHERE `a` <= '1\\' --'");
});

test('table and column names are escaped, * and expressions are kept', () => {
    assert.equal(String(Query.select('t.a, COUNT(*) AS n').from('db.t')),
        'SELECT `t`.`a`, COUNT(*) AS n FROM `db`.`t`');
});

test('select with an array of columns keeps every column', () => {
    assert.equal(String(Query.select(['a', 'b']).from('t')), 'SELECT `a`, `b` FROM `t`');
});

test('sort with an array of columns', () => {
    assert.equal(String(Query.select('*').from('t').sortAsc(['a', 'b'])), 'SELECT * FROM `t` ORDER BY `a`, `b` ASC');
});

test('sort descending', () => {
    assert.equal(String(Query.select('*').from('t').sortDesc('a')), 'SELECT * FROM `t` ORDER BY `a` DESC');
    assert.equal(String(Query.select('*').from('t').sort('a', 'DESC')), 'SELECT * FROM `t` ORDER BY `a` DESC');
});

test('sort rejects an order other than ASC or DESC', () => {
    assert.throws(() => Query.select('*').from('t').sort('a', 'DESC; DROP TABLE t'));
});

test('eq with no argument outputs a placeholder', () => {
    assert.equal(String(Query.select('*').from('t').where().attr('a').eq()), 'SELECT * FROM `t` WHERE `a` = ?');
});

test('the operation is set on the query, not on the Query class', () => {
    assert.equal(Query.select('*').from('t')._operation, 'SELECT');
    assert.equal(Query.update('t')._query._operation, 'UPDATE');
    assert.equal(Query._operation, undefined);
});

test('insert with a table name', () => {
    assert.equal(String(Query.insert('t')._query), 'INSERT INTO `t` ');
});

test('insert cols from a string or an array', () => {
    assert.equal(String(Query.insert('t').cols('a, b')._query._query), 'INSERT INTO `t` (`a`, `b`) ');
    assert.equal(String(Query.insert('t').cols(['a', 'b'])._query._query), 'INSERT INTO `t` (`a`, `b`) ');
});

test('insert values are escaped, one array per row', () => {
    assert.equal(String(Query.insert('t').cols('a, b').values(["x' --", 1], ['y', true])),
        "INSERT INTO `t` (`a`, `b`) VALUES ('x\\' --', 1), ('y', true)");
    assert.equal(String(Query.insert('t').cols('a, b').values()), 'INSERT INTO `t` (`a`, `b`) VALUES (?, ?)');
    assert.throws(() => Query.insert('t').cols('a').values("'raw'"));
});

test('delete with a table name or from()', () => {
    assert.equal(String(Query.delete('t').where().attr('id').eq(1)), 'DELETE FROM `t` WHERE `id` = 1');
    assert.equal(String(Query.delete().from('t')), 'DELETE FROM `t`');
});

test('update set with an object or a placeholder', () => {
    assert.equal(String(Query.update('t').set({ a: 'x', b: 0, c: false })),
        "UPDATE `t` SET `a` = 'x', `b` = 0, `c` = false");
    assert.equal(String(Query.update('t').set('a')), 'UPDATE `t` SET `a` = ?');
});

test('like, gt, gte, lt and lte with no argument output a placeholder', () => {
    const where = () => Query.select('*').from('t').where().attr('a');
    assert.equal(String(where().like()), 'SELECT * FROM `t` WHERE `a` LIKE ?');
    assert.equal(String(where().gt()), 'SELECT * FROM `t` WHERE `a` > ?');
    assert.equal(String(where().gte()), 'SELECT * FROM `t` WHERE `a` >= ?');
    assert.equal(String(where().lt()), 'SELECT * FROM `t` WHERE `a` < ?');
    assert.equal(String(where().lte()), 'SELECT * FROM `t` WHERE `a` <= ?');
});

test('set can be chained on an UPDATE query', () => {
    assert.equal(String(Query.update('t').set('a', 1).set({ b: 'x', c: 0 }).set('d').where().attr('id').eq(1)),
        "UPDATE `t` SET `a` = 1, `b` = 'x', `c` = 0, `d` = ? WHERE `id` = 1");
    assert.throws(() => Query.select('*').from('t').set('a', 1));
    assert.throws(() => Query.update('t').set('a', 1).where().attr('id').eq(1).set('b', 2));
});

test('connect with pool: true uses a pool', async () => {
    const calls = fakeConnection((sql, args, callback) => callback(null, [{ __count__: 1 }]), { pool: true });
    await Query.select('*').from('t').exec();
    assert.equal(calls[0].sql, 'SELECT * FROM `t`');
});

test('close ends the connection, and resolves when not connected', async () => {
    const calls = fakeConnection(() => {});
    await myjql.close();
    assert.equal(calls.ended, true);
    await myjql.close();
});

test('close rejects with the error of end()', async () => {
    const error = new Error('end failed');
    fakeConnection(() => {}, { endError: error });
    await assert.rejects(myjql.close(), error);
});

test('exec with count: false runs only the query', async () => {
    const calls = fakeConnection((sql, args, callback) => callback(null, [{ id: 1 }]));
    const result = await Query.select('*').from('t').exec([], { count: false });
    assert.equal(calls.length, 1);
    assert.equal(result.count, null);
    assert.equal(result.length, 1);
});

test('connect with count: false skips the count, exec can force it', async () => {
    const calls = fakeConnection((sql, args, callback) => callback(null, [{ __count__: 3 }]), { count: false });
    assert.equal((await Query.select('*').from('t').exec()).count, null);
    assert.equal((await Query.select('*').from('t').exec([], { count: true })).count, 3);
    assert.equal(calls.length, 3);
});

test('insert, update and delete do not count', async () => {
    const calls = fakeConnection((sql, args, callback) => callback(null, { affectedRows: 1 }));
    const result = await Query.update('t').set('a', 1).exec();
    assert.equal(calls.length, 1);
    assert.equal(result.count, null);
    assert.equal(result.length, null);
});

test('exec without a connection rejects with a clear error', async () => {
    fakeConnection(() => {});
    await myjql.close();
    await assert.rejects(Query.select('*').from('t').exec(), /myjql: call connect\(\) first/);
});

test('limit(size, page) warns once, limit({ page, size }) does not', (t) => {
    const warn = t.mock.method(process, 'emitWarning', () => {});
    assert.equal(String(Query.select('*').from('t').limit({ page: 2, size: 5 })), 'SELECT * FROM `t` LIMIT 5,5');
    assert.equal(warn.mock.callCount(), 0);
    Query.select('*').from('t').limit(5, 2);
    Query.select('*').from('t').limit(5);
    assert.equal(warn.mock.callCount(), 1);
    assert.equal(warn.mock.calls[0].arguments[2], 'MYJQL_DEP002');
});

test('the __x__ result fields stay enumerable and warn once', async (t) => {
    fakeConnection((sql, args, callback) =>
        callback(null, sql.startsWith('SELECT COUNT') ? [{ __count__: 5 }] : [{ id: 1 }]));
    const result = await Query.select('*').from('t').exec();
    const warn = t.mock.method(process, 'emitWarning', () => {});
    assert.deepEqual(
        [result.__length__, result.__count__, result.__page__, result.__size__, result.__sort__],
        [1, 5, 0, null, 'ASC']);
    assert.ok(Object.keys(result).includes('__count__'));
    assert.equal(warn.mock.callCount(), 1);
    assert.equal(warn.mock.calls[0].arguments[2], 'MYJQL_DEP003');
});

test('toSQL binds the values as placeholders', () => {
    const query = Query.select('*').from('t').where().attr('a').eq('x').and().attr('b').gt(2);
    assert.deepEqual(query.toSQL(), { sql: 'SELECT * FROM `t` WHERE `a` = ? AND `b` > ?', values: ['x', 2] });
    assert.equal(String(query), "SELECT * FROM `t` WHERE `a` = 'x' AND `b` > 2");
});

test('toSQL fills the empty placeholders in order, then adds the extra values', () => {
    const query = Query.select('*').from('t').where().attr('a').eq().and().attr('b').eq(1).and().attr('c').like();
    assert.deepEqual(query.toSQL(['x', '%y']).values, ['x', 1, '%y']);
    assert.equal(String(query), 'SELECT * FROM `t` WHERE `a` = ? AND `b` = 1 AND `c` LIKE ?');
    assert.deepEqual(Query.of('SELECT ? + ?').toSQL([1, 2]), { sql: 'SELECT ? + ?', values: [1, 2] });
});

test('insert, update and set bind their values', () => {
    assert.deepEqual(Query.insert('t').cols('a, b').values([1, 'x']).toSQL(),
        { sql: 'INSERT INTO `t` (`a`, `b`) VALUES (?, ?)', values: [1, 'x'] });
    assert.deepEqual(Query.update('t').set('a', 1).set({ b: 'x' }).where().attr('id').eq(3).toSQL(),
        { sql: 'UPDATE `t` SET `a` = ?, `b` = ? WHERE `id` = ?', values: [1, 'x', 3] });
});

test('LIMIT goes last, even before sort()', () => {
    assert.equal(String(Query.select('*').from('t').limit({ page: 1, size: 5 }).sortDesc('a')),
        'SELECT * FROM `t` ORDER BY `a` DESC LIMIT 0,5');
});

test('exec sends the SQL with placeholders and the values', async () => {
    const calls = fakeConnection((sql, args, callback) => callback(null, []), { count: false });
    await Query.select('*').from('t').where().attr('a').eq('x').and().attr('b').eq().exec([2]);
    assert.deepEqual(calls[0], { sql: 'SELECT * FROM `t` WHERE `a` = ? AND `b` = ?', args: ['x', 2] });
});

test('count runs on the query without its LIMIT, with the same values', async () => {
    const calls = fakeConnection((sql, args, callback) =>
        callback(null, sql.startsWith('SELECT COUNT') ? [{ __count__: 2 }] : [{ id: 1 }]));
    const result = await Query.select('*').from('t').where().attr('a').eq('x').limit({ page: 1, size: 1 }).exec();
    assert.deepEqual(calls[1], {
        sql: 'SELECT COUNT(*) AS __count__ FROM (SELECT * FROM `t` WHERE `a` = ?) AS c',
        args: ['x']
    });
    assert.equal(result.count, 2);
});
