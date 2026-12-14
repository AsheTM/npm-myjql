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
exports["default"] = deprecatedConnect;
Object.defineProperty(exports, "execute", {
  enumerable: true,
  get: function get() {
    return _statement.execute;
  }
});
var _connection = require("./connection.js");
var _utils = require("./utils.js");
var _constants = require("./constants.js");
var _statement = require("./statement.js");
var _query = require("./query.js");
/**
 *  @deprecated Use the named export: `import { connect } from 'myjql'`. Removed in v2.0.0.
 */
function deprecatedConnect() {
  (0, _utils.deprecate)('MYJQL_DEP001', "myjql: the default export is deprecated, use `import { connect } from 'myjql'`");
  return _connection.connect.apply(void 0, arguments);
}