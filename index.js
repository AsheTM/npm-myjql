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
    this._sort = ORDER.ASC; // Oreder enum
    this._where = null; // Where instance
  }
  _createClass(Query, [{
    key: "where",
    value: function where() {
      /**
       *  @returns        Query instance | Where instance
       */
      if (!this._where) return this._where = new Where(this);
      return this;
    }
  }, {
    key: "and",
    value: function and() {
      /**
       *  @returns        Query instance | Where instance
       */
      if (this._where) {
        this._query += ' AND ';
        return this._where;
      }
      return this;
    }
  }, {
    key: "limit",
    value: function limit() {
      var arg1 = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : {
        page: 1,
        size: null
      };
      var arg2 = arguments.length > 1 ? arguments[1] : undefined;
      /**
       *  @argument       arg1
       *  @type           number | { page: number, size: number }
       *  @returns        Query instance
       *  
       *  ----------------
       *  
       *  @argument       arg2
       *  @type           number
       *  @returns        Query instance
       */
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
  }, {
    key: "sort",
    value: function sort(col, order) {
      /**
       *  @argument       col
       *  @type           string | Array<string>
       *  @returns        Query instance
       *  
       *  ----------------
       *  
       *  @argument       order
       *  @type           ORDER enum values | { sort: ORDER enum values }
       *  @returns        Query instance
       */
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
  }, {
    key: "sortAsc",
    value: function sortAsc(col) {
      /**
       *  @argument       col
       *  @type           string | Array<string>
       *  @returns        Query instance
       */
      return this.sort(col, ORDER.ASC);
    }
  }, {
    key: "sortDesc",
    value: function sortDesc(col) {
      /**
       *  @argument       col
       *  @type           string | Array<string>
       *  @returns        Query instance
       */
      return this.sort(col, ORDER.DESC);
    }
  }, {
    key: "exec",
    value: function exec(arg) {
      /**
       *  @argument       arg
       *  @type           string | number | boolean | Array<string | number | boolean | Array<...>>
       *  @returns        
       */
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
  }, {
    key: "toString",
    value: function toString() {
      /**
       *  @returnsstring
       */
      return this._query;
    }
  }], [{
    key: 'of',
    value: function of(query) {
      return new Query(query);
    }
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
  function Select(query) {
    _classCallCheck(this, Select);
    /**
     *  @argument       query
     *  @type           Query instance
     */
    this._query = query;
  }
  _createClass(Select, [{
    key: "from",
    value: function from(table) {
      /**
       *  @argument       table
       *  @type           string | number | boolean
       *  @returns        Query instance
       */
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
  function Where(query) {
    _classCallCheck(this, Where);
    /**
     *  @argument       query
     *  @type           Query instance
     */
    this._query = query;
    this._query._query += ' WHERE ';
  }
  _createClass(Where, [{
    key: "attr",
    value: function attr(col) {
      /**
       *  @argument       col
       *  @type           string
       *  @returns        Statment instance
       */
      switch (true) {
        case _lodash["default"].isString(col):
          this._query._query += escapeIdentifiers(col);
          break;
        default:
          throwErrorWrongArgs();
      }
      return new Statment(this._query);
    }
  }]);
  return Where;
}();
var Statment = /*#__PURE__*/function () {
  function Statment(query) {
    _classCallCheck(this, Statment);
    /**
     *  @argument       query
     *  @type           Query instance
     */
    this._query = query;
  }
  _createClass(Statment, [{
    key: "eq",
    value: function eq(val) {
      /**
       *  @argument       val
       *  @type           number | string | boolean
       *  @returns        Query instance
       */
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
  }, {
    key: "equals",
    value: function equals(val) {
      /**
       *  @argument       val
       *  @type           number | string | boolean
       *  @returns        Query instance
       */
      return this.eq(val);
    }
  }, {
    key: "gt",
    value: function gt(val, equal) {
      /**
       *  @argument       val
       *  @type           number | string
       *  @returns        Query instance
       *  
       *  ----------------
       *  
       *  @argument       equal
       *  @type           boolean
       *  @returns        Query instance
       */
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
  }, {
    key: "gte",
    value: function gte(val) {
      /**
       *  @argument       val
       *  @type           number | string
       *  @returns        Query instance
       */
      return this.gt(val, true);
    }
  }, {
    key: "lt",
    value: function lt(val, equal) {
      /**
       *  @argument       val
       *  @type           number | string
       *  @returns        Query instance
       *  
       *  ----------------
       *  
       *  @argument       equal
       *  @type           boolean
       *  @returns        Query instance
       */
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
  }, {
    key: "lte",
    value: function lte(val) {
      /**
       *  @argument       val
       *  @type           number | string
       *  @returns        Query instance
       */
      return this.lt(val, true);
    }
  }, {
    key: "like",
    value: function like(val) {
      /**
       *  @argument       val
       *  @type           number | string | boolean
       *  @returns        Query instance
       */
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
  return Statment;
}(); //////////////////////////////////////////////////////
// INSERT
//////////////////////////////////////////////////////
var Insert = /*#__PURE__*/function () {
  function Insert(query) {
    _classCallCheck(this, Insert);
    /**
     *  @argument       query
     *  @type           Query instance
     */
    this._query = query;
  }
  _createClass(Insert, [{
    key: "cols",
    value: function cols(columns) {
      /**
       *  @argument       columns
       *  @type           string | Array<string>
       *  @returns        Insert instance
       */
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
  }, {
    key: "values",
    value: function values() {
      for (var _len = arguments.length, columnValues = new Array(_len), _key = 0; _key < _len; _key++) {
        columnValues[_key] = arguments[_key];
      }
      /**
       *  @argument       columnValues
       *  @type           Array<any> (one array per row)
       *  @returns        Query instance
       */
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
  function Update(query) {
    _classCallCheck(this, Update);
    /**
     *  @argument       query
     *  @type           Query instance
     */
    this._query = query;
    this._query._query += 'SET ';
  }
  _createClass(Update, [{
    key: "set",
    value: function set(col, val) {
      /**
       *  @argument       col
       *  @type           Array<{ column: string, value: any }> | string
       *  @returns        Query instance
       *  
       *  ---------------
       *  
       *  @argument       val
       *  @type           any
       *  @returns        Query instance
       */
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
      this._query._query += columns.reduce(function (acc, item) {
        return "".concat(acc ? acc + ', ' : '').concat(escapeIdentifiers(item.column), " = ").concat(item.value);
      }, null);
      return this._query;
    }
  }]);
  return Update;
}(); //////////////////////////////////////////////////////
// DELETE
//////////////////////////////////////////////////////
var Delete = /*#__PURE__*/function () {
  function Delete(query) {
    _classCallCheck(this, Delete);
    /**
     *  @argument       query
     *  @type           Query isntance
     */
    this._query = query;
    this._query._query = 'DELETE FROM ';
    this._query._operation = 'DELETE';
  }
  _createClass(Delete, [{
    key: "from",
    value: function from(table) {
      /**
       *  @argument       table
       *  @type           string | number | boolean
       *  @returns        Query instance
       */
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
