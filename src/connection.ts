import { isServer } from '@ashetm/platform';
import connection from 'mysql2';
import type { Connection, ConnectionOptions, Pool, PoolOptions } from 'mysql2';

/** The options of `connect()`. */
export interface ConnectOptions {
    /** `true` creates a pool instead of one connection. */
    pool?: boolean;
    /** `false` skips the COUNT query of every `exec()`. */
    count?: boolean;
}

/** @internal */
export var My: { SQL: Connection | Pool | null, count: boolean } = Object.seal({
    SQL:    null,
    count:  true
});

/**
 *  Connects to MySQL, with one connection or a pool.
 *  @param connectionConfig The options of `mysql2.createConnection`, or of `mysql2.createPool` with `pool`.
 *  @param options `pool: true` creates a pool instead of one connection.
 *  `count: false` skips the COUNT query of every `exec()`.
 *  @returns The `mysql2` connection or pool.
 *  @throws When called outside a server (a browser page or a web worker).
 */
export function connect(connectionConfig: PoolOptions, options: ConnectOptions & { pool: true }): Pool;
export function connect(connectionConfig: ConnectionOptions, options?: ConnectOptions & { pool?: false }): Connection;
export function connect(connectionConfig: ConnectionOptions | PoolOptions, options: ConnectOptions = {}): Connection | Pool {
    if(!isServer())
        throw new Error('myjql: connect() runs on a server only; never send database credentials to the browser');
    My.count = options.count !== false;
    return My.SQL = options.pool
        ? connection.createPool(connectionConfig)
        : connection.createConnection(connectionConfig);
}

/**
 *  Ends the connection or the pool, and forgets it.
 *  @returns Resolves once ended, at once when not connected.
 */
export function close(): Promise<void> {
    const sql = My.SQL;
    My.SQL = null;
    return new Promise((resolve, reject) => {
        if(!sql)
            return resolve();
        (sql as Connection).end((error: unknown) => error ? reject(error) : resolve());
    });
}

/** @internal */
export function query(sql: string, values: unknown[], callback: (error: Error | null, result: any) => void): void {
    if(!My.SQL)
        throw new Error('myjql: call connect() first');
    (My.SQL as Connection).query(sql, values, callback);
}
