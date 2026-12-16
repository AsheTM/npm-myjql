import { ORDER } from './constants.js';
import { Delete } from './delete.js';
import { Insert } from './insert.js';
import { Select } from './select.js';
import { execute } from './statement.js';
import { Update } from './update.js';
import { format } from 'mysql2';
import { deprecate, escapeIdentifiers, HOLE, isArray, isBoolean, isNumber, isObject, isString, setPairs, throwErrorWrongArgs } from './utils.js';
import { Where } from './where.js';

export class Query {

    constructor(query, col = []) {
        this._operation = null;     // Operation (SELECT, UPDATE, DELETE, INSERT)
        switch(false) {
            case isArray(col): 
            case isString(query): 
                throwErrorWrongArgs();
        }
        this._query = query;        // String
        this._col   = col;          // Array of String
        this._table = '';           // String
        this._page  = 0;            // Number
        this._size  = null;         // Number
        this._sort  = ORDER.ASC;    // Order enum
        this._where = null;         // Where instance
        this._values = [];          // Bound values, HOLE for the ones given to exec()
        this._limit = '';           // LIMIT clause, added last
    }

    /**
     *  Wraps your own SQL string.
     *  @param {string} query The SQL.
     *  @returns {Query}
     */
    static ['of'](query) {
        return new Query(query);
    }

    /**
     *  Starts a SELECT query.
     *  @param {string|Array<string>} [cols='*'] A comma-separated list or an array of columns.
     *  @returns {Select}
     */
    static select(cols = '*') {
        let 
            columns = [], 
            query = 'SELECT';
        switch(true) {
            case isArray(cols):
            case isString(cols):
                columns = [cols].flat(Infinity);
                break;
            default: 
                throwErrorWrongArgs();
        }
        query += ' ' + columns.map(escapeIdentifiers).join(', ');
        const select = new Query(query, columns);
        select._operation = 'SELECT';
        return new Select(select);
    }

    /**
     *  Starts an INSERT query.
     *  @param {string} table The table name.
     *  @returns {Insert}
     */
    static insert(table) {
        let query = new Query("INSERT INTO ");
        query._operation = "INSERT";
        switch(true) {
            case isString(table): 
                query._query += escapeIdentifiers(query._table = table) + " ";
                break;
            default: 
                throwErrorWrongArgs();
        }
        return new Insert(query);
    }

    /**
     *  Starts an UPDATE query.
     *  @param {string} table The table name.
     *  @returns {Update}
     */
    static update(table) {
        let query = new Query('UPDATE ');
        query._operation = 'UPDATE';
        switch(true) {
            case isString(table): 
                query._table = table;
                break;
            default: 
                throwErrorWrongArgs();
        }
        query._query += escapeIdentifiers(table) + ' ';
        return new Update(query);
    }

    /**
     *  Starts a DELETE query.
     *  @param {string} [table] The table name. Without it, call `from()`.
     *  @returns {Delete|Query} The DELETE builder without a table, else the query.
     */
    static delete(table) {
        let deleteFrom = new Delete(new Query(''));
        switch(true) {
            case isString(table):
                return deleteFrom.from(table);
            default: 
                return deleteFrom;
        }
    }

    /**
     *  Starts the WHERE clause. Called again, it returns the same query.
     *  @returns {Where|Query} The WHERE builder the first time, else the query.
     */
    where() {
        if(!this._where)
            return this._where = new Where(this);
        return this;
    }

    /**
     *  Adds AND to the WHERE clause.
     *  @returns {Where|Query} The WHERE builder, or the query when there is no WHERE clause yet.
     */
    and() {
        if(this._where) {
            this._query += ' AND ';
            return this._where;
        } 
        return this;
    }

    /**
     *  Adds a LIMIT clause. Pages start at 1.
     *  @param {number|{page: number, size: number}} [arg1] An object with the page and the size. A number (the size) is deprecated.
     *  @param {number} [arg2] Deprecated: the page, when `arg1` is the size.
     *  @returns {Query}
     */
    limit(arg1 = { page: 1, size: null }, arg2) {
        if(!isObject(arg1) || arg2 !== undefined) 
            deprecate('MYJQL_DEP002', 'myjql: limit(size, page) is deprecated, use limit({ page, size })');
        this._size = +arg1.size || Number(arg1) || +this._size;
        this._page = (Number(arg2) || +arg1.page || +this._page) - 1;
        switch(true) {
            case this._page < 0: 
            case this._size <= 0: 
                this._page = 1;
                this._size = null;
                break;
            case isNumber(this._size) && isNumber(this._page): 
                this._limit = ` LIMIT ${ this._page * this._size + ',' + this._size }`;
        }
        return this;
    }

    /**
     *  Adds an ORDER BY clause.
     *  @param {string|Array<string>} col The column, a comma-separated list or an array of columns.
     *  @param {'ASC'|'DESC'|{sort: 'ASC'|'DESC'}} [order='ASC'] The order. Any other value throws.
     *  @returns {Query}
     */
    sort(col, order) {
        let 
            column      = '', 
            sortOrder   = String((isObject(order) ? order.sort : order) || ORDER.ASC).toUpperCase();
        if(!Object.values(ORDER).includes(sortOrder))
            throwErrorWrongArgs();
        switch(true) {
            case isArray(col):
                col = col.join(', ');
            case isString(col):
                column += col;
                break;
            default:
                throwErrorWrongArgs();
        }
        this._sort = sortOrder;
        this._query += ` ORDER BY ${ escapeIdentifiers(column) + ' ' + this._sort }`;
        return this;
    }

    /**
     *  Adds an ORDER BY ... ASC clause.
     *  @param {string|Array<string>} col The column or columns.
     *  @returns {Query}
     */
    sortAsc(col) {
        return this.sort(col, ORDER.ASC);
    }

    /**
     *  Adds an ORDER BY ... DESC clause.
     *  @param {string|Array<string>} col The column or columns.
     *  @returns {Query}
     */
    sortDesc(col) {
        return this.sort(col, ORDER.DESC);
    }

    /**
     *  Runs the query, then, for a SELECT, counts the rows that match it, without its LIMIT.
     *  @param {string|number|boolean|Array<*>} [arg] The values of the `?` placeholders, in order.
     *  @param {{count?: boolean}} [options] `count: false` skips the COUNT query; `true` forces it. Only SELECT counts.
     *  @returns {Promise<{data: Array<Object>, length: ?number, count: ?number, page: number, size: ?number, sort: string}>} The `__length__`, `__count__`, `__page__`, `__size__` and `__sort__` fields are deprecated aliases.
     */
    exec(arg, options) {
        let array = [];
        switch(true) {
            case isString(arg): 
            case isNumber(arg): 
            case isBoolean(arg): 
            case isArray(arg): 
                array = [arg].flat(Infinity);
                break;
        }
        return execute(this, array, options);
    }

    /**
     *  The SQL with `?` placeholders and the values to bind.
     *  @param {Array<*>} [args] The values of the placeholders left empty (`eq()` without a value), in order.
     *  Extra values are added at the end, for the `?` of `Query.of()`.
     *  @returns {{sql: string, values: Array<*>}}
     */
    toSQL(args = []) {
        let i = 0;
        const values = this._values.map(value => value === HOLE ? args[i++] : value);
        return { sql: this._query + this._limit, values: values.concat(args.slice(i)) };
    }

    /**
     *  Adds more columns to the SET clause of an UPDATE query, before `where()`.
     *  @param {string|Object<string, *>} col The column, or an object of columns and values.
     *  @param {*} [val] The value when `col` is a column. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    set(col, val) {
        if(this._operation !== 'UPDATE' || this._where)
            throwErrorWrongArgs();
        this._query += ', ' + setPairs(this, col, val);
        return this;
    }

    /**
     *  @returns {string} The SQL with the values escaped inline, for debugging. Empty placeholders stay `?`.
     */
    toString() {
        return format(this._query + this._limit, this._values);
    }
    
}
