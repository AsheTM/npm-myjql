import connection from 'mysql2';
import { escapeIdentifiers, isArray, isString, throwErrorWrongArgs } from './utils.js';

export class Insert {

    /**
     *  @param {Query} query The query to build on.
     */
    constructor(query) {
        this._query = query;
    }

    /**
     *  Sets the columns of the INSERT.
     *  @param {string|Array<string>} columns A comma-separated list or an array of columns.
     *  @returns {Insert}
     */
    cols(columns) {
        let cols = [];
        switch(true) {
            case isString(columns): 
                cols = columns.split(',');
                break;
            case isArray(columns): 
                cols = columns;
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._col = cols.map(col => col.trim());
        this._query._query += `(${ escapeIdentifiers(this._query._col.join(',')) }) `;
        return this;
    }

    /**
     *  Adds the VALUES rows. Each value is escaped.
     *  @param {...Array<*>} columnValues One array per row. Without rows, one `?` per column.
     *  @returns {Query}
     */
    values(...columnValues) {
        const rows = columnValues.length
            ? columnValues.map(row => {
                if(!isArray(row))
                    throwErrorWrongArgs();
                return row.map(value => connection.escape(value));
            })
            : [this._query._col.map(() => '?')];
        this._query._query += 'VALUES ' + rows.map(row => `(${ row.join(', ') })`).join(', ');
        return this._query;
    }

}
