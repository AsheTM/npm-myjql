"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.HOLE = void 0;
exports.bind = bind;
exports.deprecate = deprecate;
exports.escapeIdentifiers = escapeIdentifiers;
exports.isUndefined = exports.isString = exports.isObject = exports.isNumber = exports.isBoolean = exports.isArray = void 0;
exports.setPairs = setPairs;
exports.throwErrorWrongArgs = throwErrorWrongArgs;
var _mysql = _interopRequireDefault(require("mysql2"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
// Type checks, with the behaviour of the lodash functions they replace.
var isString = exports.isString = function isString(val) {
  return typeof val === 'string';
};
var isNumber = exports.isNumber = function isNumber(val) {
  return typeof val === 'number';
};
var isBoolean = exports.isBoolean = function isBoolean(val) {
  return typeof val === 'boolean';
};
var isArray = exports.isArray = Array.isArray;
var isObject = exports.isObject = function isObject(val) {
  return val !== null && (_typeof(val) === 'object' || typeof val === 'function');
};
var isUndefined = exports.isUndefined = function isUndefined(val) {
  return val === undefined;
};

// Escapes plain table and column names with backticks; keeps `*` and
// passes expressions (for example `COUNT(*)`) through unchanged.
function escapeIdentifiers(names) {
  return String(names).split(',').map(function (name) {
    return name.trim();
  }).map(function (name) {
    return /^[\w.]+$/.test(name) ? _mysql["default"].escapeId(name) : name;
  }).join(', ');
}
function throwErrorWrongArgs() {
  throw new Error("Wrong args given !");
}

// A value given later to `exec()`; `toString()` prints it as `?`.
var HOLE = exports.HOLE = Object.freeze({
  toSqlString: function toSqlString() {
    return '?';
  }
});

// Stores the value on the query and returns its `?` placeholder.
// No value stores a HOLE, filled by `exec()`.
function bind(query, val) {
  query._values.push(isUndefined(val) ? HOLE : val);
  return '?';
}

// Builds `col = value` pairs from a column and a value, or from an object.
function setPairs(query, col, val) {
  var columns = [];
  switch (true) {
    case isString(col):
      columns = [{
        column: col,
        value: bind(query, val)
      }];
      break;
    case isObject(col):
      for (var column in col) {
        columns.push({
          column: column,
          value: bind(query, col[column])
        });
      }
      break;
    default:
      throwErrorWrongArgs();
  }
  return columns.map(function (item) {
    return "".concat(escapeIdentifiers(item.column), " = ").concat(item.value);
  }).join(', ');
}

// Emits a DeprecationWarning once per code and per process.
var warned = new Set();
function deprecate(code, message) {
  if (warned.has(code)) return;
  warned.add(code);
  process.emitWarning(message, 'DeprecationWarning', code);
}