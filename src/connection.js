import connection from 'mysql';

export var My = Object.seal({
    SQL: null
});

/**
 *  Connects to MySQL, with one connection or a pool.
 *  @param {Object} connectionConfig The options of `mysql.createConnection`, or of `mysql.createPool` with `pool`.
 *  @param {{pool?: boolean}} [options] `pool: true` creates a pool instead of one connection.
 *  @returns {Object} The `mysql` connection or pool.
 */
export function connect(connectionConfig, options = {}) {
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
    return My.SQL.query(...args);
}
