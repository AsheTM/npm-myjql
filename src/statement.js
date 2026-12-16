import { My, query } from './connection.js';

// Counts the rows that match the query, without its LIMIT.
export function count(statement, values) {
    return new Promise((resolve, reject) => {
        query(`SELECT COUNT(*) AS count FROM (${ statement._query }) AS c`, values, (error, result, fields) => {
            if(error) 
                return reject(error);
            resolve(result[0].count);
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
            (withCount ? count(statement, values) : Promise.resolve(null)).then(total => resolve({
                data:   result, 
                length: select ? result.length : null, 
                count:  total, 
                page:   statement._page, 
                size:   statement._size, 
                sort:   statement._sort
            }), reject);
        });
    });
}
