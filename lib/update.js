"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Update = void 0;
var _utils = require("./utils.js");
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
var Update = exports.Update = /*#__PURE__*/function () {
  /**
   *  @param {Query} query The query to build on.
   */
  function Update(query) {
    _classCallCheck(this, Update);
    this._query = query;
    this._query._query += 'SET ';
  }

  /**
   *  Adds the SET clause. Each value is bound to a `?` placeholder.
   *  @param {string|Object<string, *>} col The column, or an object of columns and values.
   *  @param {*} [val] The value when `col` is a column. Without it, a `?` placeholder.
   *  @returns {Query}
   */
  _createClass(Update, [{
    key: "set",
    value: function set(col, val) {
      this._query._query += (0, _utils.setPairs)(this._query, col, val);
      return this._query;
    }
  }]);
  return Update;
}();