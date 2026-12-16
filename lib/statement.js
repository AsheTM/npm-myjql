"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.count = count;
exports.execute = execute;
var _connection = require("./connection.js");
var _constants = require("./constants.js");
var _utils = require("./utils.js");
// Counts the rows that match the query, without its LIMIT.
function count(statement, values) {
  return new Promise(function (resolve, reject) {
    (0, _connection.query)("SELECT COUNT(*) AS ".concat(_constants.ALIAS.COUNT, " FROM (").concat(statement._query, ") AS c"), values, function (error, result, fields) {
      if (error) return reject(error);
      resolve(result[0][_constants.ALIAS.COUNT]);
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
        return resolve(withAliases({
          data: result,
          length: select ? result.length : null,
          count: total,
          page: statement._page,
          size: statement._size,
          sort: statement._sort
        }));
      }, reject);
    });
  });
}

// Adds the deprecated `__x__` fields as enumerable getters that warn once.
function withAliases(result) {
  var _loop = function _loop() {
    var key = _arr[_i];
    Object.defineProperty(result, _constants.ALIAS[key.toUpperCase()], {
      enumerable: true,
      get: function get() {
        (0, _utils.deprecate)('MYJQL_DEP003', "myjql: the ".concat(_constants.ALIAS[key.toUpperCase()], " result field is deprecated, use ").concat(key));
        return result[key];
      }
    });
  };
  for (var _i = 0, _arr = ['length', 'count', 'page', 'size', 'sort']; _i < _arr.length; _i++) {
    _loop();
  }
  return result;
}