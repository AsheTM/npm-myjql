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

export function query(...args) {
    return My.SQL.query(...args);
}
