"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Statement = void 0;
var _mysql = _interopRequireDefault(require("mysql2"));
var _utils = require("./utils.js");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
var Statement = exports.Statement = /*#__PURE__*/function () {
  /**
   *  @param {Query} query The query to build on.
   */
  function Statement(query) {
    _classCallCheck(this, Statement);
    this._query = query;
  }

  /**
   *  Adds `= value`.
   *  @param {number|string|boolean} [val] The value. Without it, a `?` placeholder.
   *  @returns {Query}
   */
  _createClass(Statement, [{
    key: "eq",
    value: function eq(val) {
      var value = '?';
      switch (true) {
        case (0, _utils.isUndefined)(val):
          break;
        case (0, _utils.isNumber)(val):
        case (0, _utils.isBoolean)(val):
          value = val;
          break;
        case (0, _utils.isString)(val):
          value = _mysql["default"].escape(String(val));
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      this._query._query += " = ".concat(value);
      return this._query;
    }
    /**
     *  Same as `eq()`.
     *  @param {number|string|boolean} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
  }, {
    key: "equals",
    value: function equals(val) {
      return this.eq(val);
    }
    /**
     *  Adds `> value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @param {boolean} [equal] When true, adds `>=` instead.
     *  @returns {Query}
     */
  }, {
    key: "gt",
    value: function gt(val, equal) {
      var value = '?';
      switch (true) {
        case (0, _utils.isUndefined)(val):
          break;
        case (0, _utils.isString)(val) && !Number.isNaN(val):
        case (0, _utils.isNumber)(val):
          value = _mysql["default"].escape(val);
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      this._query._query += " >".concat(equal ? '=' : '', " ").concat(value);
      return this._query;
    }
    /**
     *  Adds `>= value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
  }, {
    key: "gte",
    value: function gte(val) {
      return this.gt(val, true);
    }
    /**
     *  Adds `< value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @param {boolean} [equal] When true, adds `<=` instead.
     *  @returns {Query}
     */
  }, {
    key: "lt",
    value: function lt(val, equal) {
      var value = '?';
      switch (true) {
        case (0, _utils.isUndefined)(val):
          break;
        case (0, _utils.isString)(val) && !Number.isNaN(val):
        case (0, _utils.isNumber)(val):
          value = _mysql["default"].escape(val);
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      this._query._query += " <".concat(equal ? '=' : '', " ").concat(value);
      return this._query;
    }
    /**
     *  Adds `<= value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
  }, {
    key: "lte",
    value: function lte(val) {
      return this.lt(val, true);
    }
    /**
     *  Adds `LIKE value`.
     *  @param {number|string|boolean} [val] The pattern. Without it, a `?` placeholder.
     *  @returns {Query}
     */
  }, {
    key: "like",
    value: function like(val) {
      var value = '?';
      switch (true) {
        case (0, _utils.isUndefined)(val):
          break;
        case (0, _utils.isNumber)(val):
        case (0, _utils.isBoolean)(val):
        case (0, _utils.isString)(val):
          value = _mysql["default"].escape(String(val));
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      this._query._query += " LIKE ".concat(value);
      return this._query;
    }
  }]);
  return Statement;
}();