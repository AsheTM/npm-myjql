import { Statement } from './comparison.js';
import { escapeIdentifiers, isString, throwErrorWrongArgs } from './utils.js';

export class Where {

    /**
     *  @param {Query} query The query to build on.
     */
    constructor(query) {
        this._query = query;
        this._query._query += ' WHERE ';
    }

    /**
     *  Sets the column of the condition.
     *  @param {string} col The column name.
     *  @returns {Statement} The comparison builder.
     */
    attr(col) {
        switch(true) {
            case isString(col): 
                this._query._query += escapeIdentifiers(col);
                break;
            default: 
                throwErrorWrongArgs();
        }
        return new Statement(this._query);
    }
    
}
