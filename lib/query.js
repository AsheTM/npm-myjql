"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Query = void 0;
var _constants = require("./constants.js");
var _delete2 = require("./delete.js");
var _insert = require("./insert.js");
var _select = require("./select.js");
var _statement = require("./statement.js");
var _update = require("./update.js");
var _mysql = require("mysql2");
var _utils = require("./utils.js");
var _where = require("./where.js");
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
var Query = exports.Query = /*#__PURE__*/function () {
  function Query(query) {
    var col = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : [];
    _classCallCheck(this, Query);
    this._operation = null; // Operation (SELECT, UPDATE, DELETE, INSERT)
    switch (false) {
      case (0, _utils.isArray)(col):
      case (0, _utils.isString)(query):
        (0, _utils.throwErrorWrongArgs)();
    }
    this._query = query; // String
    this._col = col; // Array of String
    this._table = ''; // String
    this._page = 0; // Number
    this._size = null; // Number
    this._sort = _constants.ORDER.ASC; // Order enum
    this._where = null; // Where instance
    this._values = []; // Bound values, HOLE for the ones given to exec()
    this._limit = ''; // LIMIT clause, added last
  }

  /**
   *  Wraps your own SQL string.
   *  @param {string} query The SQL.
   *  @returns {Query}
   */
  _createClass(Query, [{
    key: "where",
    /**
     *  Starts the WHERE clause. Called again, it returns the same query.
     *  @returns {Where|Query} The WHERE builder the first time, else the query.
     */
    value: function where() {
      if (!this._where) return this._where = new _where.Where(this);
      return this;
    }
    /**
     *  Adds AND to the WHERE clause.
     *  @returns {Where|Query} The WHERE builder, or the query when there is no WHERE clause yet.
     */
  }, {
    key: "and",
    value: function and() {
      if (this._where) {
        this._query += ' AND ';
        return this._where;
      }
      return this;
    }
    /**
     *  Adds a LIMIT clause. Pages start at 1.
     *  @param {number|{page: number, size: number}} [arg1] An object with the page and the size. A number (the size) is deprecated.
     *  @param {number} [arg2] Deprecated: the page, when `arg1` is the size.
     *  @returns {Query}
     */
  }, {
    key: "limit",
    value: function limit() {
      var arg1 = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : {
        page: 1,
        size: null
      };
      var arg2 = arguments.length > 1 ? arguments[1] : undefined;
      if (!(0, _utils.isObject)(arg1) || arg2 !== undefined) (0, _utils.deprecate)('MYJQL_DEP002', 'myjql: limit(size, page) is deprecated, use limit({ page, size })');
      this._size = +arg1.size || Number(arg1) || +this._size;
      this._page = (Number(arg2) || +arg1.page || +this._page) - 1;
      switch (true) {
        case this._page < 0:
        case this._size <= 0:
          this._page = 1;
          this._size = null;
          break;
        case (0, _utils.isNumber)(this._size) && (0, _utils.isNumber)(this._page):
          this._limit = " LIMIT ".concat(this._page * this._size + ',' + this._size);
      }
      return this;
    }
    /**
     *  Adds an ORDER BY clause.
     *  @param {string|Array<string>} col The column, a comma-separated list or an array of columns.
     *  @param {'ASC'|'DESC'|{sort: 'ASC'|'DESC'}} [order='ASC'] The order. Any other value throws.
     *  @returns {Query}
     */
  }, {
    key: "sort",
    value: function sort(col, order) {
      var column = '',
        sortOrder = String(((0, _utils.isObject)(order) ? order.sort : order) || _constants.ORDER.ASC).toUpperCase();
      if (!Object.values(_constants.ORDER).includes(sortOrder)) (0, _utils.throwErrorWrongArgs)();
      switch (true) {
        case (0, _utils.isArray)(col):
          col = col.join(', ');
        case (0, _utils.isString)(col):
          column += col;
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      this._sort = sortOrder;
      this._query += " ORDER BY ".concat((0, _utils.escapeIdentifiers)(column) + ' ' + this._sort);
      return this;
    }
    /**
     *  Adds an ORDER BY ... ASC clause.
     *  @param {string|Array<string>} col The column or columns.
     *  @returns {Query}
     */
  }, {
    key: "sortAsc",
    value: function sortAsc(col) {
      return this.sort(col, _constants.ORDER.ASC);
    }
    /**
     *  Adds an ORDER BY ... DESC clause.
     *  @param {string|Array<string>} col The column or columns.
     *  @returns {Query}
     */
  }, {
    key: "sortDesc",
    value: function sortDesc(col) {
      return this.sort(col, _constants.ORDER.DESC);
    }
    /**
     *  Runs the query, then, for a SELECT, counts the rows that match it, without its LIMIT.
     *  @param {string|number|boolean|Array<*>} [arg] The values of the `?` placeholders, in order.
     *  @param {{count?: boolean}} [options] `count: false` skips the COUNT query; `true` forces it. Only SELECT counts.
     *  @returns {Promise<{data: Array<Object>, length: ?number, count: ?number, page: number, size: ?number, sort: string}>} The `__length__`, `__count__`, `__page__`, `__size__` and `__sort__` fields are deprecated aliases.
     */
  }, {
    key: "exec",
    value: function exec(arg, options) {
      var array = [];
      switch (true) {
        case (0, _utils.isString)(arg):
        case (0, _utils.isNumber)(arg):
        case (0, _utils.isBoolean)(arg):
        case (0, _utils.isArray)(arg):
          array = [arg].flat(Infinity);
          break;
      }
      return (0, _statement.execute)(this, array, options);
    }
    /**
     *  The SQL with `?` placeholders and the values to bind.
     *  @param {Array<*>} [args] The values of the placeholders left empty (`eq()` without a value), in order.
     *  Extra values are added at the end, for the `?` of `Query.of()`.
     *  @returns {{sql: string, values: Array<*>}}
     */
  }, {
    key: "toSQL",
    value: function toSQL() {
      var args = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : [];
      var i = 0;
      var values = this._values.map(function (value) {
        return value === _utils.HOLE ? args[i++] : value;
      });
      return {
        sql: this._query + this._limit,
        values: values.concat(args.slice(i))
      };
    }
    /**
     *  Adds more columns to the SET clause of an UPDATE query, before `where()`.
     *  @param {string|Object<string, *>} col The column, or an object of columns and values.
     *  @param {*} [val] The value when `col` is a column. Without it, a `?` placeholder.
     *  @returns {Query}
     */
  }, {
    key: "set",
    value: function set(col, val) {
      if (this._operation !== 'UPDATE' || this._where) (0, _utils.throwErrorWrongArgs)();
      this._query += ', ' + (0, _utils.setPairs)(this, col, val);
      return this;
    }
    /**
     *  @returns {string} The SQL with the values escaped inline, for debugging. Empty placeholders stay `?`.
     */
  }, {
    key: "toString",
    value: function toString() {
      return (0, _mysql.format)(this._query + this._limit, this._values);
    }
  }], [{
    key: 'of',
    value: function of(query) {
      return new Query(query);
    }
    /**
     *  Starts a SELECT query.
     *  @param {string|Array<string>} [cols='*'] A comma-separated list or an array of columns.
     *  @returns {Select}
     */
  }, {
    key: "select",
    value: function select() {
      var cols = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : '*';
      var columns = [],
        query = 'SELECT';
      switch (true) {
        case (0, _utils.isArray)(cols):
        case (0, _utils.isString)(cols):
          columns = [cols].flat(Infinity);
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      query += ' ' + columns.map(_utils.escapeIdentifiers).join(', ');
      var select = new Query(query, columns);
      select._operation = 'SELECT';
      return new _select.Select(select);
    }
    /**
     *  Starts an INSERT query.
     *  @param {string} table The table name.
     *  @returns {Insert}
     */
  }, {
    key: "insert",
    value: function insert(table) {
      var query = new Query("INSERT INTO ");
      query._operation = "INSERT";
      switch (true) {
        case (0, _utils.isString)(table):
          query._query += (0, _utils.escapeIdentifiers)(query._table = table) + " ";
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      return new _insert.Insert(query);
    }
    /**
     *  Starts an UPDATE query.
     *  @param {string} table The table name.
     *  @returns {Update}
     */
  }, {
    key: "update",
    value: function update(table) {
      var query = new Query('UPDATE ');
      query._operation = 'UPDATE';
      switch (true) {
        case (0, _utils.isString)(table):
          query._table = table;
          break;
        default:
          (0, _utils.throwErrorWrongArgs)();
      }
      query._query += (0, _utils.escapeIdentifiers)(table) + ' ';
      return new _update.Update(query);
    }
    /**
     *  Starts a DELETE query.
     *  @param {string} [table] The table name. Without it, call `from()`.
     *  @returns {Delete|Query} The DELETE builder without a table, else the query.
     */
  }, {
    key: "delete",
    value: function _delete(table) {
      var deleteFrom = new _delete2.Delete(new Query(''));
      switch (true) {
        case (0, _utils.isString)(table):
          return deleteFrom.from(table);
        default:
          return deleteFrom;
      }
    }
  }]);
  return Query;
}();