import connection from 'mysql2';

export var My = Object.seal({
    SQL:    null,
    count:  true
});

/**
 *  Connects to MySQL, with one connection or a pool.
 *  @param {Object} connectionConfig The options of `mysql2.createConnection`, or of `mysql2.createPool` with `pool`.
 *  @param {{pool?: boolean, count?: boolean}} [options] `pool: true` creates a pool instead of one connection.
 *  `count: false` skips the COUNT query of every `exec()`.
 *  @returns {Object} The `mysql2` connection or pool.
 */
export function connect(connectionConfig, options = {}) {
    My.count = options.count !== false;
    return My.SQL = options.pool
        ? connection.createPool(connectionConfig)
        : connection.createConnection(connectionConfig);
}

/**
 *  Ends the connection or the pool, and forgets it.
 *  @returns {Promise<void>} Resolves once ended, at once when not connected.
 */
export function close() {
    const sql = My.SQL;
    My.SQL = null;
    return new Promise((resolve, reject) => {
        if(!sql)
            return resolve();
        sql.end(error => error ? reject(error) : resolve());
    });
}

export function query(...args) {
    if(!My.SQL)
        throw new Error('myjql: call connect() first');
    return My.SQL.query(...args);
}
