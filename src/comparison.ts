import type { Query } from './query.js';
import { bind, isBoolean, isNumber, isString, isUndefined, throwErrorWrongArgs } from './utils.js';

export class Statement {

    /** @internal */
    _query: Query;

    /** @internal */
    constructor(query: Query) {
        this._query = query;
    }

    /**
     *  Adds `= value`.
     *  @param {number|string|boolean} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    eq(val?: number | string | boolean): Query {
        switch(true) {
            case isUndefined(val):
            case isNumber(val): 
            case isBoolean(val): 
            case isString(val): 
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` = ${ bind(this._query, val) }`;
        return this._query;
    }

    /**
     *  Same as `eq()`.
     *  @param {number|string|boolean} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    equals(val?: number | string | boolean): Query {
        return this.eq(val);
    }

    /**
     *  Adds `> value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @param {boolean} [equal] When true, adds `>=` instead.
     *  @returns {Query}
     */
    gt(val?: number | string, equal?: boolean): Query {
        switch(true) {
            case isUndefined(val):
            case isString(val): 
            case isNumber(val): 
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` >${ equal ? '=' : '' } ${ bind(this._query, val) }`;
        return this._query;
    }

    /**
     *  Adds `>= value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    gte(val?: number | string): Query {
        return this.gt(val, true);
    }

    /**
     *  Adds `< value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @param {boolean} [equal] When true, adds `<=` instead.
     *  @returns {Query}
     */
    lt(val?: number | string, equal?: boolean): Query {
        switch(true) {
            case isUndefined(val):
            case isString(val): 
            case isNumber(val): 
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` <${ equal ? '=' : '' } ${ bind(this._query, val) }`;
        return this._query;
    }

    /**
     *  Adds `<= value`.
     *  @param {number|string} [val] The value. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    lte(val?: number | string): Query {
        return this.lt(val, true);
    }

    /**
     *  Adds `LIKE value`.
     *  @param {number|string|boolean} [val] The pattern. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    like(val?: number | string | boolean): Query {
        switch(true) {
            case isUndefined(val):
                break;
            case isNumber(val): 
            case isBoolean(val): 
            case isString(val): 
                val = String(val);
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` LIKE ${ bind(this._query, val) }`;
        return this._query;
    }
    
}
