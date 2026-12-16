import { My, query } from './connection.js';
import { ALIAS } from './constants.js';
import { deprecate } from './utils.js';

// Counts the rows that match the query, without its LIMIT.
export function count(statement, values) {
    return new Promise((resolve, reject) => {
        query(`SELECT COUNT(*) AS ${ ALIAS.COUNT } FROM (${ statement._query }) AS c`, values, (error, result, fields) => {
            if(error) 
                return reject(error);
            resolve(result[0][ALIAS.COUNT]);
        });
    });
}

export function execute(statement, args, options = {}) {
    const select = statement._operation === 'SELECT';
    const withCount = select && (options.count === undefined ? My.count : options.count !== false);
    const { sql, values } = statement.toSQL(args);
    return new Promise((resolve, reject) => {
        query(sql, values, (error, result, fields) => {
            if(error) 
                return reject(error);
            (withCount ? count(statement, values) : Promise.resolve(null)).then(total => resolve(withAliases({
                data:   result, 
                length: select ? result.length : null, 
                count:  total, 
                page:   statement._page, 
                size:   statement._size, 
                sort:   statement._sort
            })), reject);
        });
    });
}

// Adds the deprecated `__x__` fields as enumerable getters that warn once.
function withAliases(result) {
    for(const key of ['length', 'count', 'page', 'size', 'sort']) 
        Object.defineProperty(result, ALIAS[key.toUpperCase()], {
            enumerable: true, 
            get() {
                deprecate('MYJQL_DEP003', `myjql: the ${ ALIAS[key.toUpperCase()] } result field is deprecated, use ${ key }`);
                return result[key];
            }
        });
    return result;
}
