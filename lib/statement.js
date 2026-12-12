"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.count = count;
exports.execute = execute;
var _connection = require("./connection.js");
var _constants = require("./constants.js");
var _utils = require("./utils.js");
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: !0, configurable: !0, writable: !0 }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
function count(table) {
  return new Promise(function (resolve, reject) {
    (0, _connection.query)("SELECT COUNT(*) as ".concat(_constants.ALIAS.COUNT, " FROM ").concat((0, _utils.escapeIdentifiers)(table)), function (error, result, fields) {
      if (error) return reject(error);
      resolve(result[0][_constants.ALIAS.COUNT]);
    });
  });
}
function execute(statement, args) {
  var options = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : {};
  var select = statement._operation === 'SELECT';
  var withCount = select && (options.count === undefined ? _connection.My.count : options.count !== false);
  return new Promise(function (resolve, reject) {
    (0, _connection.query)(statement._query, args, function (error, result, fields) {
      if (error) return reject(error);
      (withCount ? count(statement._table) : Promise.resolve(null)).then(function (total) {
        var _resolve;
        return resolve((_resolve = {
          data: result
        }, _defineProperty(_resolve, _constants.ALIAS.LENGTH, select ? result.length : null), _defineProperty(_resolve, _constants.ALIAS.COUNT, total), _defineProperty(_resolve, _constants.ALIAS.PAGE, statement._page), _defineProperty(_resolve, _constants.ALIAS.SIZE, statement._size), _defineProperty(_resolve, _constants.ALIAS.SORT, statement._sort), _resolve));
      }, reject);
    });
  });
}