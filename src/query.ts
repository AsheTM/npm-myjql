import { ORDER, type Order } from './constants.js';
import { Delete } from './delete.js';
import { Insert } from './insert.js';
import { Select } from './select.js';
import { execute, type ExecOptions, type Result } from './statement.js';
import { Update } from './update.js';
import connection from 'mysql2';
import { escapeIdentifiers, HOLE, isArray, isBoolean, isNumber, isObject, isString, setPairs, throwErrorWrongArgs } from './utils.js';
import { Where } from './where.js';

export class Query {

    /** @internal */ _operation: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE' | null = null;
    /** @internal */ _query: string;
    /** @internal */ _col: string[];
    /** @internal */ _table = '';
    /** @internal */ _page = 0;
    /** @internal */ _size: number | null = null;
    /** @internal */ _sort: Order = ORDER.ASC;
    /** @internal */ _where: Where | null = null;
    /** @internal */ _values: unknown[] = [];    // Bound values, HOLE for the ones given to exec()
    /** @internal */ _limit = '';                // LIMIT clause, added last

    /**
     *  Prefer `Query.of()`, `Query.select()` and the other static methods.
     *  @param query The SQL.
     */
    constructor(query: string, col: string[] = []) {
        switch(false) {
            case isArray(col): 
            case isString(query): 
                throwErrorWrongArgs();
        }
        this._query = query;
        this._col   = col;
    }

    /**
     *  Wraps your own SQL string.
     *  @param {string} query The SQL.
     *  @returns {Query}
     */
    static of(query: string): Query {
        return new Query(query);
    }

    /**
     *  Starts a SELECT query.
     *  @param {string|Array<string>} [cols='*'] A comma-separated list or an array of columns.
     *  @returns {Select}
     */
    static select(cols: string | string[] = '*'): Select {
        let 
            columns: string[] = [], 
            query = 'SELECT';
        switch(true) {
            case isArray(cols):
            case isString(cols):
                columns = [cols].flat(Infinity) as string[];
                break;
            default: 
                throwErrorWrongArgs();
        }
        query += ' ' + columns.map(col => escapeIdentifiers(col)).join(', ');
        const select = new Query(query, columns);
        select._operation = 'SELECT';
        return new Select(select);
    }

    /**
     *  Starts an INSERT query.
     *  @param {string} table The table name.
     *  @returns {Insert}
     */
    static insert(table: string): Insert {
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
    static update(table: string): Update {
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
    static delete(table: string): Query;
    static delete(): Delete;
    static delete(table?: string): Delete | Query {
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
     *  @returns {Where} The WHERE builder.
     */
    // shortcut: a 2nd call returns the query at runtime, typed as Where for the usual chain; fix with a breaking change.
    where(): Where {
        if(!this._where)
            return this._where = new Where(this);
        return this as unknown as Where;
    }

    /**
     *  Adds AND to the WHERE clause.
     *  @returns {Where|Query} The WHERE builder, or the query when there is no WHERE clause yet.
     */
    and(): Where {
        if(this._where) {
            this._query += ' AND ';
            return this._where;
        } 
        return this as unknown as Where;
    }

    /**
     *  Adds a LIMIT clause. Pages start at 1.
     *  @param {{page: number, size: number}} [options] The page and the size. Anything else throws.
     *  @returns {Query}
     */
    limit(options: { page?: number, size?: number | null } = { page: 1, size: null }): Query {
        if(!isObject(options) || arguments.length > 1) 
            throwErrorWrongArgs();
        const size = +(options.size ?? 0) || +(this._size ?? 0);
        this._size = size;
        this._page = (+(options.page ?? 0) || +this._page) - 1;
        switch(true) {
            case this._page < 0: 
            case size <= 0: 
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
    sort(col: string | string[], order?: Order | Lowercase<Order> | { sort: Order | Lowercase<Order> }): Query {
        let 
            column      = '', 
            sortOrder   = String((isObject(order) ? order.sort : order) || ORDER.ASC).toUpperCase() as Order;
        if(!Object.values(ORDER).includes(sortOrder))
            throwErrorWrongArgs();
        switch(true) {
            case isArray(col):
                column += col.join(', ');
                break;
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
    sortAsc(col: string | string[]): Query {
        return this.sort(col, ORDER.ASC);
    }

    /**
     *  Adds an ORDER BY ... DESC clause.
     *  @param {string|Array<string>} col The column or columns.
     *  @returns {Query}
     */
    sortDesc(col: string | string[]): Query {
        return this.sort(col, ORDER.DESC);
    }

    /**
     *  Runs the query, then, for a SELECT, counts the rows that match it, without its LIMIT.
     *  @param {string|number|boolean|Array<*>} [arg] The values of the `?` placeholders, in order.
     *  @param {{count?: boolean}} [options] `count: false` skips the COUNT query; `true` forces it. Only SELECT counts.
     *  @returns {Promise<{data: Array<Object>, length: ?number, count: ?number, page: number, size: ?number, sort: string}>}
     */
    exec<Data = Array<Record<string, unknown>>>(arg?: unknown, options?: ExecOptions): Promise<Result<Data>> {
        let array: unknown[] = [];
        switch(true) {
            case isString(arg): 
            case isNumber(arg): 
            case isBoolean(arg): 
            case isArray(arg): 
                array = [arg].flat(Infinity);
                break;
        }
        return execute<Data>(this, array, options);
    }

    /**
     *  The SQL with `?` placeholders and the values to bind.
     *  @param {Array<*>} [args] The values of the placeholders left empty (`eq()` without a value), in order.
     *  Extra values are added at the end, for the `?` of `Query.of()`.
     *  @returns {{sql: string, values: Array<*>}}
     */
    toSQL(args: unknown[] = []): { sql: string, values: unknown[] } {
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
    set(col: string | Record<string, unknown>, val?: unknown): Query {
        if(this._operation !== 'UPDATE' || this._where)
            throwErrorWrongArgs();
        this._query += ', ' + setPairs(this, col, val);
        return this;
    }

    /**
     *  @returns {string} The SQL with the values escaped inline, for debugging. Empty placeholders stay `?`.
     */
    toString(): string {
        return connection.format(this._query + this._limit, this._values as Parameters<typeof connection.format>[1]);
    }
    
}
