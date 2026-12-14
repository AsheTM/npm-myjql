import { connect } from './connection.js';
import { deprecate } from './utils.js';

export { connect };
export { close } from './connection.js';
/**
 *  @deprecated Use the named export: `import { connect } from 'myjql'`. Removed in v2.0.0.
 */
export default function deprecatedConnect(...args) {
    deprecate('MYJQL_DEP001', "myjql: the default export is deprecated, use `import { connect } from 'myjql'`");
    return connect(...args);
}
export { ORDER } from './constants.js';
export { execute } from './statement.js';
export { Query } from './query.js';
