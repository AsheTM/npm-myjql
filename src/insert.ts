import type { Query } from './query.js';
import { bind, escapeIdentifiers, isArray, isString, throwErrorWrongArgs } from './utils.js';

export class Insert {

    /** @internal */
    _query: Query;

    /** @internal */
    constructor(query: Query) {
        this._query = query;
    }

    /**
     *  Sets the columns of the INSERT.
     *  @param {string|Array<string>} columns A comma-separated list or an array of columns.
     *  @returns {Insert}
     */
    cols(columns: string | string[]): Insert {
        let cols: string[] = [];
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
     *  Adds the VALUES rows. Each value is bound to a `?` placeholder.
     *  @param {...Array<*>} columnValues One array per row. Without rows, one `?` per column.
     *  @returns {Query}
     */
    values(...columnValues: unknown[][]): Query {
        const rows = columnValues.length
            ? columnValues.map(row => {
                if(!isArray(row))
                    throwErrorWrongArgs();
                return row.map(value => bind(this._query, value));
            })
            : [this._query._col.map(() => bind(this._query))];
        this._query._query += 'VALUES ' + rows.map(row => `(${ row.join(', ') })`).join(', ');
        return this._query;
    }

}
