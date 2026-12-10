"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.Query = exports.ORDER = void 0;
exports.connect = connect;
exports["default"] = void 0;
exports.execute = execute;
var _lodash = _interopRequireDefault(require("lodash"));
var _mysql = _interopRequireDefault(require("mysql"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: !0, configurable: !0, writable: !0 }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
var My = Object.seal({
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
var _default = exports["default"] = connect;
function query() {
  var _My$SQL;
  return (_My$SQL = My.SQL).query.apply(_My$SQL, arguments);
}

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
function count(table) {
  return new Promise(function (resolve, reject) {
    query("SELECT COUNT(*) as ".concat(ALIAS.COUNT, " FROM ").concat(escapeIdentifiers(table)), function (error, result, fields) {
      if (error) return reject(error);
      resolve(result[0][ALIAS.COUNT]);
    });
  });
}
var ALIAS = {
  LENGTH: '__length__',
  COUNT: '__count__',
  PAGE: '__page__',
  SIZE: '__size__',
  SORT: '__sort__'
};
var ORDER = exports.ORDER = {
  ASC: "ASC",
  DESC: "DESC"
};
function execute(statement, args) {
  return new Promise(function (resolve, reject) {
    query(statement._query, args, function (error, result, fields) {
      if (error) return reject(error);
      count(statement._table).then(function (total) {
        var _resolve;
        return resolve((_resolve = {
          data: result
        }, _defineProperty(_resolve, ALIAS.LENGTH, result.length), _defineProperty(_resolve, ALIAS.COUNT, total), _defineProperty(_resolve, ALIAS.PAGE, statement._page), _defineProperty(_resolve, ALIAS.SIZE, statement._size), _defineProperty(_resolve, ALIAS.SORT, statement._sort), _resolve));
      }, reject);
    });
  });
}

// CREATING A QUERY
//////////////////////////////////////////////////////
var Query = exports.Query = /*#__PURE__*/function () {
  function Query(query) {
    var col = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : [];
    _classCallCheck(this, Query);
    this._operation = null; // Operation (SELECT, UPDATE, DELETE, INSERT)
    switch (false) {
      case _lodash["default"].isArray(col):
      case _lodash["default"].isString(query):
        throwErrorWrongArgs();
    }
    this._query = query; // String
    this._col = col; // Array of String
    this._table = ''; // String
    this._page = 0; // Number
    this._size = null; // Number
    this._sort = ORDER.ASC; // Order enum
    this._where = null; // Where instance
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
      if (!this._where) return this._where = new Where(this);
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
     *  @param {number|{page: number, size: number}} [arg1] The page size, or an object with the page and the size.
     *  @param {number} [arg2] The page, when `arg1` is the size.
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
      this._size = +arg1.size || Number(arg1) || +this._size;
      this._page = (Number(arg2) || +arg1.page || +this._page) - 1;
      switch (true) {
        case this._page < 0:
        case this._size <= 0:
          this._page = 1;
          this._size = null;
          break;
        case _lodash["default"].isNumber(this._size) && _lodash["default"].isNumber(this._page):
          this._query += " LIMIT ".concat(this._page * this._size + ',' + this._size);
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
        sortOrder = String((_lodash["default"].isObject(order) ? order.sort : order) || ORDER.ASC).toUpperCase();
      if (!_lodash["default"].includes(_lodash["default"].values(ORDER), sortOrder)) throwErrorWrongArgs();
      switch (true) {
        case _lodash["default"].isArray(col):
          col = col.join(', ');
        case _lodash["default"].isString(col):
          column += col;
          break;
        default:
          throwErrorWrongArgs();
      }
      this._sort = sortOrder;
      this._query += " ORDER BY ".concat(escapeIdentifiers(column) + ' ' + this._sort);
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
      return this.sort(col, ORDER.ASC);
    }
    /**
     *  Adds an ORDER BY ... DESC clause.
     *  @param {string|Array<string>} col The column or columns.
     *  @returns {Query}
     */
  }, {
    key: "sortDesc",
    value: function sortDesc(col) {
      return this.sort(col, ORDER.DESC);
    }
    /**
     *  Runs the query, then counts the rows of the table.
     *  @param {string|number|boolean|Array<*>} [arg] The values of the `?` placeholders, in order.
     *  @returns {Promise<{data: Array<Object>, __length__: number, __count__: number, __page__: number, __size__: ?number, __sort__: string}>}
     */
  }, {
    key: "exec",
    value: function exec(arg) {
      var array = [];
      switch (true) {
        case _lodash["default"].isString(arg):
        case _lodash["default"].isNumber(arg):
        case _lodash["default"].isBoolean(arg):
        case _lodash["default"].isArray(arg):
          array = _lodash["default"].flattenDepth([arg], Infinity);
          break;
      }
      return execute(this, array);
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
      if (this._operation !== 'UPDATE' || this._where) throwErrorWrongArgs();
      this._query += ', ' + setPairs(col, val);
      return this;
    }
    /**
     *  @returns {string} The SQL of the query.
     */
  }, {
    key: "toString",
    value: function toString() {
      return this._query;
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
        case _lodash["default"].isArray(cols):
        case _lodash["default"].isString(cols):
          columns = _lodash["default"].flattenDepth([cols], Infinity);
          break;
        default:
          throwErrorWrongArgs();
      }
      query += ' ' + columns.map(escapeIdentifiers).join(', ');
      var select = new Query(query, columns);
      select._operation = 'SELECT';
      return new Select(select);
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
        case _lodash["default"].isString(table):
          query._query += escapeIdentifiers(query._table = table) + " ";
          break;
        default:
          throwErrorWrongArgs();
      }
      return new Insert(query);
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
        case _lodash["default"].isString(table):
          query._table = table;
          break;
        default:
          throwErrorWrongArgs();
      }
      query._query += escapeIdentifiers(table) + ' ';
      return new Update(query);
    }
    /**
     *  Starts a DELETE query.
     *  @param {string} [table] The table name. Without it, call `from()`.
     *  @returns {Delete|Query} The DELETE builder without a table, else the query.
     */
  }, {
    key: "delete",
    value: function _delete(table) {
      var deleteFrom = new Delete(new Query(''));
      switch (true) {
        case _lodash["default"].isString(table):
          return deleteFrom.from(table);
        default:
          return deleteFrom;
      }
    }
  }]);
  return Query;
}(); //////////////////////////////////////////////////////
// SELECT
//////////////////////////////////////////////////////
var Select = /*#__PURE__*/function () {
  /**
   *  @param {Query} query The query to build on.
   */
  function Select(query) {
    _classCallCheck(this, Select);
    this._query = query;
  }

  /**
   *  Sets the table.
   *  @param {string|number|boolean} table The table name.
   *  @returns {Query}
   */
  _createClass(Select, [{
    key: "from",
    value: function from(table) {
      switch (true) {
        case _lodash["default"].isBoolean(table):
        case _lodash["default"].isNumber(table):
        case _lodash["default"].isString(table):
          this._query._table = String(table);
          this._query._query += ' FROM ' + escapeIdentifiers(this._query._table);
          break;
        default:
          throwErrorWrongArgs();
      }
      return this._query;
    }
  }]);
  return Select;
}();
var Where = /*#__PURE__*/function () {
  /**
   *  @param {Query} query The query to build on.
   */
  function Where(query) {
    _classCallCheck(this, Where);
    this._query = query;
    this._query._query += ' WHERE ';
  }

  /**
   *  Sets the column of the condition.
   *  @param {string} col The column name.
   *  @returns {Statement} The comparison builder.
   */
  _createClass(Where, [{
    key: "attr",
    value: function attr(col) {
      switch (true) {
        case _lodash["default"].isString(col):
          this._query._query += escapeIdentifiers(col);
          break;
        default:
          throwErrorWrongArgs();
      }
      return new Statement(this._query);
    }
  }]);
  return Where;
}();
var Statement = /*#__PURE__*/function () {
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
        case _lodash["default"].isUndefined(val):
          break;
        case _lodash["default"].isNumber(val):
        case _lodash["default"].isBoolean(val):
          value = val;
          break;
        case _lodash["default"].isString(val):
          value = _mysql["default"].escape(String(val));
          break;
        default:
          throwErrorWrongArgs();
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
        case _lodash["default"].isUndefined(val):
          break;
        case _lodash["default"].isString(val) && !Number.isNaN(val):
        case _lodash["default"].isNumber(val):
          value = _mysql["default"].escape(val);
          break;
        default:
          throwErrorWrongArgs();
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
        case _lodash["default"].isUndefined(val):
          break;
        case _lodash["default"].isString(val) && !Number.isNaN(val):
        case _lodash["default"].isNumber(val):
          value = _mysql["default"].escape(val);
          break;
        default:
          throwErrorWrongArgs();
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
        case _lodash["default"].isUndefined(val):
          break;
        case _lodash["default"].isNumber(val):
        case _lodash["default"].isBoolean(val):
        case _lodash["default"].isString(val):
          value = _mysql["default"].escape(String(val));
          break;
        default:
          throwErrorWrongArgs();
      }
      this._query._query += " LIKE ".concat(value);
      return this._query;
    }
  }]);
  return Statement;
}(); //////////////////////////////////////////////////////
// INSERT
//////////////////////////////////////////////////////
var Insert = /*#__PURE__*/function () {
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
        case _lodash["default"].isString(columns):
          cols = columns.split(',');
          break;
        case _lodash["default"].isArray(columns):
          cols = columns;
          break;
        default:
          throwErrorWrongArgs();
      }
      this._query._col = cols.map(function (col) {
        return col.trim();
      });
      this._query._query += "(".concat(escapeIdentifiers(this._query._col.join(',')), ") ");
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
        if (!_lodash["default"].isArray(row)) throwErrorWrongArgs();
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
}(); //////////////////////////////////////////////////////
// UPDATE
//////////////////////////////////////////////////////
// No value gives a `?` placeholder; any other value is escaped.
function setValue(val) {
  return _lodash["default"].isUndefined(val) ? '?' : _mysql["default"].escape(val);
}
//////////////////////////////////////////////////////
var Update = /*#__PURE__*/function () {
  /**
   *  @param {Query} query The query to build on.
   */
  function Update(query) {
    _classCallCheck(this, Update);
    this._query = query;
    this._query._query += 'SET ';
  }

  /**
   *  Adds the SET clause. Each value is escaped.
   *  @param {string|Object<string, *>} col The column, or an object of columns and values.
   *  @param {*} [val] The value when `col` is a column. Without it, a `?` placeholder.
   *  @returns {Query}
   */
  _createClass(Update, [{
    key: "set",
    value: function set(col, val) {
      this._query._query += setPairs(col, val);
      return this._query;
    }
  }]);
  return Update;
}(); //////////////////////////////////////////////////////
// Builds `col = value` pairs from a column and a value, or from an object.
function setPairs(col, val) {
  var columns = [];
  switch (true) {
    case _lodash["default"].isString(col):
      columns = [{
        column: col,
        value: setValue(val)
      }];
      break;
    case _lodash["default"].isObject(col):
      for (var column in col) {
        columns.push({
          column: column,
          value: setValue(col[column])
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
//////////////////////////////////////////////////////

// DELETE
//////////////////////////////////////////////////////
var Delete = /*#__PURE__*/function () {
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
        case _lodash["default"].isBoolean(table):
        case _lodash["default"].isNumber(table):
        case _lodash["default"].isString(table):
          this._query._table = String(table);
          this._query._query += escapeIdentifiers(this._query._table);
          break;
        default:
          throwErrorWrongArgs();
      }
      return this._query;
    }
  }]);
  return Delete;
}(); //////////////////////////////////////////////////////
