import type { Query } from './query.js';
import { Statement } from './comparison.js';
import { escapeIdentifiers, isString, throwErrorWrongArgs } from './utils.js';

export class Where {

    /** @internal */
    _query: Query;

    /** @internal */
    constructor(query: Query) {
        this._query = query;
        this._query._query += ' WHERE ';
    }

    /**
     *  Sets the column of the condition.
     *  @param {string} col The column name.
     *  @returns {Statement} The comparison builder.
     */
    attr(col: string): Statement {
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
