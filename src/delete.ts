import type { Query } from './query.js';
import { escapeIdentifiers, isBoolean, isNumber, isString, throwErrorWrongArgs } from './utils.js';

export class Delete {

    /** @internal */
    _query: Query;

    /** @internal */
    constructor(query: Query) {
        this._query = query;
        this._query._query = 'DELETE FROM ';
        this._query._operation = 'DELETE';
    }

    /**
     *  Sets the table.
     *  @param {string|number|boolean} table The table name.
     *  @returns {Query}
     */
    from(table: string | number | boolean): Query {
        switch(true) {
            case isBoolean(table): 
            case isNumber(table): 
            case isString(table): 
                this._query._table = String(table);
                this._query._query += escapeIdentifiers(this._query._table);
                break;
            default: 
                throwErrorWrongArgs();
        }
        return this._query;
    }
    
}
