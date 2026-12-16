import { setPairs } from './utils.js';

export class Update {

    /**
     *  @param {Query} query The query to build on.
     */
    constructor(query) {
        this._query = query;
        this._query._query += 'SET ';
    }

    /**
     *  Adds the SET clause. Each value is bound to a `?` placeholder.
     *  @param {string|Object<string, *>} col The column, or an object of columns and values.
     *  @param {*} [val] The value when `col` is a column. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    set(col, val) {
        this._query._query += setPairs(this._query, col, val);
        return this._query;
    }
    
}
