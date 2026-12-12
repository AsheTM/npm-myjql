"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.My = void 0;
exports.connect = connect;
exports.query = query;
var _mysql = _interopRequireDefault(require("mysql"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
var My = exports.My = Object.seal({
  SQL: null
});

/**
 *  Connects to MySQL, with one connection or a pool.
 *  @param {Object} connectionConfig The options of `mysql.createConnection`, or of `mysql.createPool` with `pool`.
 *  @param {{pool?: boolean}} [options] `pool: true` creates a pool instead of one connection.
 *  @returns {Object} The `mysql` connection or pool.
 */
function connect(connectionConfig) {
  var options = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : {};
  return My.SQL = options.pool ? _mysql["default"].createPool(connectionConfig) : _mysql["default"].createConnection(connectionConfig);
}
function query() {
  var _My$SQL;
  return (_My$SQL = My.SQL).query.apply(_My$SQL, arguments);
}