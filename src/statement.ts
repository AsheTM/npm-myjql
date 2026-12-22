import type { Nullable } from '@ashetm/types';
import { My, query } from './connection.js';
import type { Order } from './constants.js';
import type { Query } from './query.js';

/** The options of `exec()`. */
export interface ExecOptions {
    /** `false` skips the COUNT query; `true` forces it. Only SELECT counts. */
    count?: boolean;
}

/**
 *  What `exec()` resolves with.
 *  `Data` is what MySQL returns: the rows for SELECT (`exec<User[]>()`),
 *  a `ResultSetHeader` from `mysql2` for INSERT, UPDATE and DELETE.
 */
export interface Result<Data = Array<Record<string, unknown>>> {
    data:   Data;
    /** The number of rows in `data`. `null` for other queries than SELECT. */
    length: Nullable<number>;
    /** The number of rows that match the query, without its LIMIT. `null` with `count: false`, and for other queries than SELECT. */
    count:  Nullable<number>;
    /** The page from `limit()`, starting at 0. */
    page:   number;
    /** The page size from `limit()`, or `null`. */
    size:   Nullable<number>;
    sort:   Order;
}

// Counts the rows that match the query, without its LIMIT.
export function count(statement: Query, values: unknown[]): Promise<number> {
    return new Promise((resolve, reject) => {
        query(`SELECT COUNT(*) AS count FROM (${ statement._query }) AS c`, values, (error, result) => {
            if(error) 
                return reject(error);
            resolve(result[0].count);
        });
    });
}

/**
 *  Runs a query, then, for a SELECT, counts the rows that match it, without its LIMIT.
 *  @param statement The query.
 *  @param args The values of the empty `?` placeholders, in order.
 *  @param options `count: false` skips the COUNT query; `true` forces it.
 */
export function execute<Data = Array<Record<string, unknown>>>(statement: Query, args: unknown[], options: ExecOptions = {}): Promise<Result<Data>> {
    const select = statement._operation === 'SELECT';
    const withCount = select && (options.count === undefined ? My.count : options.count !== false);
    const { sql, values } = statement.toSQL(args);
    return new Promise((resolve, reject) => {
        query(sql, values, (error, result) => {
            if(error) 
                return reject(error);
            (withCount ? count(statement, values) : Promise.resolve(null)).then(total => resolve({
                data:   result, 
                length: select ? result.length : null, 
                count:  total, 
                page:   statement._page, 
                size:   statement._size, 
                sort:   statement._sort
            }), reject);
        });
    });
}
