// Checked with `npm run typecheck` (tsc, no emit): valid calls compile, `@ts-expect-error` lines must fail.
import { connect, close, Query, ORDER, type Result, type Order } from 'myjql';
import type { Connection, Pool, ResultSetHeader } from 'mysql2';

const connection: Connection = connect({ host: 'localhost' });
const pool: Pool = connect({ host: 'localhost', connectionLimit: 10 }, { pool: true, count: false });
const closed: Promise<void> = close();

const select: Query = Query.select(['a', 'b']).from('t')
    .where().attr('a').eq(1)
    .and().attr('b').like('%x')
    .and().attr('c').gte('3')
    .limit({ page: 1, size: 10 })
    .sortDesc('a');

interface User { id: number, name: string }
const users: Promise<Result<User[]>> = Query.select('*').from('users').exec<User[]>();
const rows: Promise<Result<Record<string, unknown>[]>> = Query.of('SELECT 1').exec([1], { count: false });
const inserted: Promise<Result<ResultSetHeader>> = Query.insert('t').cols('a, b').values([1, 'x']).exec<ResultSetHeader>();
const updated: Query = Query.update('t').set('a', 1).set({ b: 2 }).where().attr('id').eq();
const deleted: Query = Query.delete().from('t');
const sql: { sql: string, values: unknown[] } = Query.delete('t').toSQL([1]);
const order: Order = ORDER.DESC;
Query.select('*').from('t').sort('a', 'desc').sort(['a', 'b'], { sort: 'ASC' });

// @ts-expect-error limit(size, page) was removed in 2.0
Query.select('*').from('t').limit(5, 2);
// @ts-expect-error only ASC or DESC
Query.select('*').from('t').sort('a', 'UP');
// @ts-expect-error comparisons take a number, a string or a boolean
Query.select('*').from('t').where().attr('a').eq({});
// @ts-expect-error internal fields are not in the types
Query.of('SELECT 1')._query;
// @ts-expect-error count is a number or null
const wrong: Promise<Result<User[]>> = Query.select('*').from('users').exec<User[]>().then(r => ({ ...r, count: 'x' }));

export { connection, pool, closed, select, users, rows, inserted, updated, deleted, sql, order, wrong };
