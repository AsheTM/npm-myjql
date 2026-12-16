"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Insert = void 0;
var _mysql = _interopRequireDefault(require("mysql2"));
var _utils = require("./utils.js");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
var Insert = exports.Insert = /*#__PURE__*/function () {
  /**
   *  @param {Query} query The query to build on.
   */
  function Insert(query) {
    _classCallCheck(this, Insert);
    this._query = query;
  }

  /**
   *  Sets the columns of the INSERT.
   *  @param {string|Array<string>} columns A comma-separated list or an array of columns.
   *  @returns {Insert}
   */
  _createClass(Insert, [{
    key: "cols",
    value: function cols(columns) {
      var cols = [];
      switch (true) {
        case (0, _utils.isString)(columns):
          cols = columns.split(',');
          break;
        case (0, _utils.isArray)(columns):
          cols = columns;
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      this._query._col = cols.map(function (col) {
        return col.trim();
      });
      this._query._query += "(".concat((0, _utils.escapeIdentifiers)(this._query._col.join(',')), ") ");
      return this;
    }
    /**
     *  Adds the VALUES rows. Each value is escaped.
     *  @param {...Array<*>} columnValues One array per row. Without rows, one `?` per column.
     *  @returns {Query}
     */
  }, {
    key: "values",
    value: function values() {
      for (var _len = arguments.length, columnValues = new Array(_len), _key = 0; _key < _len; _key++) {
        columnValues[_key] = arguments[_key];
      }
      var rows = columnValues.length ? columnValues.map(function (row) {
        if (!(0, _utils.isArray)(row)) (0, _utils.throwErrorWrongArgs)();
        return row.map(function (value) {
          return _mysql["default"].escape(value);
        });
      }) : [this._query._col.map(function () {
        return '?';
      })];
      this._query._query += 'VALUES ' + rows.map(function (row) {
        return "(".concat(row.join(', '), ")");
      }).join(', ');
      return this._query;
    }
  }]);
  return Insert;
}();