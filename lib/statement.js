"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.count = count;
exports.execute = execute;
var _connection = require("./connection.js");
// Counts the rows that match the query, without its LIMIT.
function count(statement, values) {
  return new Promise(function (resolve, reject) {
    (0, _connection.query)("SELECT COUNT(*) AS count FROM (".concat(statement._query, ") AS c"), values, function (error, result, fields) {
      if (error) return reject(error);
      resolve(result[0].count);
    });
  });
}
function execute(statement, args) {
  var options = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : {};
  var select = statement._operation === 'SELECT';
  var withCount = select && (options.count === undefined ? _connection.My.count : options.count !== false);
  var _statement$toSQL = statement.toSQL(args),
    sql = _statement$toSQL.sql,
    values = _statement$toSQL.values;
  return new Promise(function (resolve, reject) {
    (0, _connection.query)(sql, values, function (error, result, fields) {
      if (error) return reject(error);
      (withCount ? count(statement, values) : Promise.resolve(null)).then(function (total) {
        return resolve({
          data: result,
          length: select ? result.length : null,
          count: total,
          page: statement._page,
          size: statement._size,
          sort: statement._sort
        });
      }, reject);
    });
  });
}