"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Delete = void 0;
var _utils = require("./utils.js");
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
var Delete = exports.Delete = /*#__PURE__*/function () {
  /**
   *  @param {Query} query The query to build on.
   */
  function Delete(query) {
    _classCallCheck(this, Delete);
    this._query = query;
    this._query._query = 'DELETE FROM ';
    this._query._operation = 'DELETE';
  }

  /**
   *  Sets the table.
   *  @param {string|number|boolean} table The table name.
   *  @returns {Query}
   */
  _createClass(Delete, [{
    key: "from",
    value: function from(table) {
      switch (true) {
        case (0, _utils.isBoolean)(table):
        case (0, _utils.isNumber)(table):
        case (0, _utils.isString)(table):
          this._query._table = String(table);
          this._query._query += (0, _utils.escapeIdentifiers)(this._query._table);
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      return this._query;
    }
  }]);
  return Delete;
}();