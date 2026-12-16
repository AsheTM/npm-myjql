import connection from 'mysql2';
import { isBoolean, isNumber, isString, isUndefined, throwErrorWrongArgs } from './utils.js';

export class Statement {

    /**
     *  @param {Query} query The query to build on.
     */
    constructor(query) {
        this._query = query;
    }

    /**
     *  Adds `= value`.
     *  @param {number|string|boolean} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    eq(val) {
        let value = '?';
        switch(true) {
            case isUndefined(val):
                break;
            case isNumber(val): 
            case isBoolean(val): 
                value = val;
                break;
            case isString(val): 
                value = connection.escape(String(val));
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` = ${ value }`;
        return this._query;
    }

    /**
     *  Same as `eq()`.
     *  @param {number|string|boolean} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    equals(val) {
        return this.eq(val);
    }

    /**
     *  Adds `> value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @param {boolean} [equal] When true, adds `>=` instead.
     *  @returns {Query}
     */
    gt(val, equal) {
        let value = '?';
        switch(true) {
            case isUndefined(val):
                break;
            case isString(val) && !Number.isNaN(val): 
            case isNumber(val): 
                value = connection.escape(val);
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` >${ equal ? '=' : '' } ${ value }`;
        return this._query;
    }

    /**
     *  Adds `>= value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    gte(val) {
        return this.gt(val, true);
    }

    /**
     *  Adds `< value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @param {boolean} [equal] When true, adds `<=` instead.
     *  @returns {Query}
     */
    lt(val, equal) {
        let value = '?';
        switch(true) {
            case isUndefined(val):
                break;
            case isString(val) && !Number.isNaN(val): 
            case isNumber(val): 
                value = connection.escape(val);
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` <${ equal ? '=' : '' } ${ value }`;
        return this._query;
    }

    /**
     *  Adds `<= value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    lte(val) {
        return this.lt(val, true);
    }

    /**
     *  Adds `LIKE value`.
     *  @param {number|string|boolean} [val] The pattern. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    like(val) {
        let value = '?';
        switch(true) {
            case isUndefined(val):
                break;
            case isNumber(val): 
            case isBoolean(val): 
            case isString(val): 
                value = connection.escape(String(val));
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` LIKE ${ value }`;
        return this._query;
    }
    
}
