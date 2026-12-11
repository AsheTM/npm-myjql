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
 *  Connects to MySQL. The options are those of `mysql.createConnection`.
 *  @param {Object} connectionConfig The connection options.
 *  @returns {Object} The `mysql` connection.
 */
function connect(connectionConfig) {
  return My.SQL = _mysql["default"].createConnection(connectionConfig);
}
function query() {
  var _My$SQL;
  return (_My$SQL = My.SQL).query.apply(_My$SQL, arguments);
}