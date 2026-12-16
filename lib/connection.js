"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.My = void 0;
exports.close = close;
exports.connect = connect;
exports.query = query;
var _mysql = _interopRequireDefault(require("mysql2"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
var My = exports.My = Object.seal({
  SQL: null,
  count: true
});

/**
 *  Connects to MySQL, with one connection or a pool.
 *  @param {Object} connectionConfig The options of `mysql2.createConnection`, or of `mysql2.createPool` with `pool`.
 *  @param {{pool?: boolean, count?: boolean}} [options] `pool: true` creates a pool instead of one connection.
 *  `count: false` skips the COUNT query of every `exec()`.
 *  @returns {Object} The `mysql2` connection or pool.
 */
function connect(connectionConfig) {
  var options = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : {};
  My.count = options.count !== false;
  return My.SQL = options.pool ? _mysql["default"].createPool(connectionConfig) : _mysql["default"].createConnection(connectionConfig);
}

/**
 *  Ends the connection or the pool, and forgets it.
 *  @returns {Promise<void>} Resolves once ended, at once when not connected.
 */
function close() {
  var sql = My.SQL;
  My.SQL = null;
  return new Promise(function (resolve, reject) {
    if (!sql) return resolve();
    sql.end(function (error) {
      return error ? reject(error) : resolve();
    });
  });
}
function query() {
  var _My$SQL;
  if (!My.SQL) throw new Error('myjql: call connect() first');
  return (_My$SQL = My.SQL).query.apply(_My$SQL, arguments);
}