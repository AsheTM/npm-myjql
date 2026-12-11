import connection               from 'mysql';

// Type checks, with the behaviour of the lodash functions they replace.
const isString    = val => typeof val === 'string';
const isNumber    = val => typeof val === 'number';
const isBoolean   = val => typeof val === 'boolean';
const isArray     = Array.isArray;
const isObject    = val => val !== null && (typeof val === 'object' || typeof val === 'function');
const isUndefined = val => val === undefined;


var My = Object.seal({
    SQL: null
});

/**
 *  Connects to MySQL. The options are those of `mysql.createConnection`.
 *  @param {Object} connectionConfig The connection options.
 *  @returns {Object} The `mysql` connection.
 */
export function connect(connectionConfig) {
    return My.SQL = connection.createConnection(connectionConfig)
}

export default connect;

function query(...args) {
    return My.SQL.query(...args);
}

// Escapes plain table and column names with backticks; keeps `*` and
// passes expressions (for example `COUNT(*)`) through unchanged.
function escapeIdentifiers(names) {
    return String(names)
        .split(',')
        .map(name => name.trim())
        .map(name => /^[\w.]+$/.test(name) ? connection.escapeId(name) : name)
        .join(', ');
}

function throwErrorWrongArgs() {
    throw new Error("Wrong args given !");
}

function count(table) {
    return new Promise((resolve, reject) => {
        query(`SELECT COUNT(*) as ${ ALIAS.COUNT } FROM ${ escapeIdentifiers(table) }`, (error, result, fields) => {
            if(error) 
                return reject(error);
            resolve(result[0][ALIAS.COUNT]);
        });
    });
}

const ALIAS = {
    LENGTH: '__length__', 
    COUNT:  '__count__', 
    PAGE:   '__page__', 
    SIZE:   '__size__', 
    SORT:   '__sort__'
};

export const ORDER = {
    ASC:    "ASC", 
    DESC:   "DESC", 
};

export function execute(statement, args) {
    return new Promise((resolve, reject) => {
        query(statement._query, args, (error, result, fields) => {
            if(error) 
                return reject(error);
            count(statement._table).then(total => resolve({
                data:           result, 
                [ALIAS.LENGTH]: result.length, 
                [ALIAS.COUNT]:  total, 
                [ALIAS.PAGE]:   statement._page, 
                [ALIAS.SIZE]:   statement._size, 
                [ALIAS.SORT]:   statement._sort
            }), reject);
        });
    });
}


// CREATING A QUERY
//////////////////////////////////////////////////////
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
     *  @param {number|{page: number, size: number}} [arg1] The page size, or an object with the page and the size.
     *  @param {number} [arg2] The page, when `arg1` is the size.
     *  @returns {Query}
     */
    limit(arg1 = { page: 1, size: null }, arg2) {
        this._size = +arg1.size || Number(arg1) || +this._size;
        this._page = (Number(arg2) || +arg1.page || +this._page) - 1;
        switch(true) {
            case this._page < 0: 
            case this._size <= 0: 
                this._page = 1;
                this._size = null;
                break;
            case isNumber(this._size) && isNumber(this._page): 
                this._query += ` LIMIT ${ this._page * this._size + ',' + this._size }`;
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
     *  Runs the query, then counts the rows of the table.
     *  @param {string|number|boolean|Array<*>} [arg] The values of the `?` placeholders, in order.
     *  @returns {Promise<{data: Array<Object>, __length__: number, __count__: number, __page__: number, __size__: ?number, __sort__: string}>}
     */
    exec(arg) {
        let array = [];
        switch(true) {
            case isString(arg): 
            case isNumber(arg): 
            case isBoolean(arg): 
            case isArray(arg): 
                array = [arg].flat(Infinity);
                break;
        }
        return execute(this, array);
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
        this._query += ', ' + setPairs(col, val);
        return this;
    }

    /**
     *  @returns {string} The SQL of the query.
     */
    toString() {
        return this._query;
    }
    
}
//////////////////////////////////////////////////////

// SELECT
//////////////////////////////////////////////////////
class Select {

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

class Where {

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

class Statement {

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
//////////////////////////////////////////////////////

// INSERT
//////////////////////////////////////////////////////
class Insert {

    /**
     *  @param {Query} query The query to build on.
     */
    constructor(query) {
        this._query = query;
    }

    /**
     *  Sets the columns of the INSERT.
     *  @param {string|Array<string>} columns A comma-separated list or an array of columns.
     *  @returns {Insert}
     */
    cols(columns) {
        let cols = [];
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
     *  Adds the VALUES rows. Each value is escaped.
     *  @param {...Array<*>} columnValues One array per row. Without rows, one `?` per column.
     *  @returns {Query}
     */
    values(...columnValues) {
        const rows = columnValues.length
            ? columnValues.map(row => {
                if(!isArray(row))
                    throwErrorWrongArgs();
                return row.map(value => connection.escape(value));
            })
            : [this._query._col.map(() => '?')];
        this._query._query += 'VALUES ' + rows.map(row => `(${ row.join(', ') })`).join(', ');
        return this._query;
    }

}
//////////////////////////////////////////////////////

// UPDATE
//////////////////////////////////////////////////////
// No value gives a `?` placeholder; any other value is escaped.
function setValue(val) {
    return isUndefined(val) ? '?' : connection.escape(val);
}
//////////////////////////////////////////////////////
class Update {

    /**
     *  @param {Query} query The query to build on.
     */
    constructor(query) {
        this._query = query;
        this._query._query += 'SET ';
    }

    /**
     *  Adds the SET clause. Each value is escaped.
     *  @param {string|Object<string, *>} col The column, or an object of columns and values.
     *  @param {*} [val] The value when `col` is a column. Without it, a `?` placeholder.
     *  @returns {Query}
     */
    set(col, val) {
        this._query._query += setPairs(col, val);
        return this._query;
    }
    
}
//////////////////////////////////////////////////////
// Builds `col = value` pairs from a column and a value, or from an object.
function setPairs(col, val) {
    let columns = [];
    switch(true) {
        case isString(col):
            columns = [
                {
                    column: col, 
                    value:  setValue(val)
                }
            ]; 
            break;
        case isObject(col): 
            for(let column in col) {
                columns.push({
                    column, 
                    value:  setValue(col[column])
                });
            }
            break;
        default: 
            throwErrorWrongArgs();
    }
    return columns.map(item => `${ escapeIdentifiers(item.column) } = ${ item.value }`).join(', ');
}
//////////////////////////////////////////////////////

// DELETE
//////////////////////////////////////////////////////
class Delete {

    /**
     *  @param {Query} query The query to build on.
     */
    constructor(query) {
        this._query = query;
        this._query._query = 'DELETE FROM ';
        this._query._operation = 'DELETE';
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
                this._query._query += escapeIdentifiers(this._query._table);
                break;
            default: 
                throwErrorWrongArgs();
        }
        return this._query;
    }
    
}
//////////////////////////////////////////////////////
