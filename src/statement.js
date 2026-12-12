import { My, query } from './connection.js';
import { ALIAS } from './constants.js';
import { escapeIdentifiers } from './utils.js';

export function count(table) {
    return new Promise((resolve, reject) => {
        query(`SELECT COUNT(*) as ${ ALIAS.COUNT } FROM ${ escapeIdentifiers(table) }`, (error, result, fields) => {
            if(error) 
                return reject(error);
            resolve(result[0][ALIAS.COUNT]);
        });
    });
}

export function execute(statement, args, options = {}) {
    const select = statement._operation === 'SELECT';
    const withCount = select && (options.count === undefined ? My.count : options.count !== false);
    return new Promise((resolve, reject) => {
        query(statement._query, args, (error, result, fields) => {
            if(error) 
                return reject(error);
            (withCount ? count(statement._table) : Promise.resolve(null)).then(total => resolve({
                data:           result, 
                [ALIAS.LENGTH]: select ? result.length : null, 
                [ALIAS.COUNT]:  total, 
                [ALIAS.PAGE]:   statement._page, 
                [ALIAS.SIZE]:   statement._size, 
                [ALIAS.SORT]:   statement._sort
            }), reject);
        });
    });
}
