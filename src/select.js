import { escapeIdentifiers, isBoolean, isNumber, isString, throwErrorWrongArgs } from './utils.js';

export class Select {

    /**
     *  @param {Query} query The query to build on.
     */
    constructor(query) {
        this._query = query;
    }

    /**
     *  Sets the table.
     *  @param {string|number|boolean} table The table name.
     *  @returns {Query}
     */
    from(table) {
        switch(true) {
            case isBoolean(table): 
            case isNumber(table): 
            case isString(table): 
                this._query._table = String(table);
                this._query._query += ' FROM ' + escapeIdentifiers(this._query._table);
                break;
            default: 
                throwErrorWrongArgs();
        }
        return this._query;
    }
    
}
