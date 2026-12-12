"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
Object.defineProperty(exports, "ORDER", {
  enumerable: true,
  get: function get() {
    return _constants.ORDER;
  }
});
Object.defineProperty(exports, "Query", {
  enumerable: true,
  get: function get() {
    return _query.Query;
  }
});
Object.defineProperty(exports, "close", {
  enumerable: true,
  get: function get() {
    return _connection.close;
  }
});
Object.defineProperty(exports, "connect", {
  enumerable: true,
  get: function get() {
    return _connection.connect;
  }
});
exports["default"] = void 0;
Object.defineProperty(exports, "execute", {
  enumerable: true,
  get: function get() {
    return _statement.execute;
  }
});
var _connection = require("./connection.js");
var _constants = require("./constants.js");
var _statement = require("./statement.js");
var _query = require("./query.js");
var _default = exports["default"] = _connection.connect;