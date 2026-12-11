import connection from 'mysql';

export var My = Object.seal({
    SQL: null
});

/**
 *  Connects to MySQL. The options are those of `mysql.createConnection`.
 *  @param {Object} connectionConfig The connection options.
 *  @returns {Object} The `mysql` connection.
 */
export function connect(connectionConfig) {
    return My.SQL = connection.createConnection(connectionConfig)
}

export function query(...args) {
    return My.SQL.query(...args);
}
