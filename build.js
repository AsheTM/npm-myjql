import _                        from 'lodash';
import connection               from 'mysql';


var My = Object.seal({
    SQL: null
});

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
            case _.isArray(col): 
            case _.isString(query): 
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

    static ['of'](query) {
        return new Query(query);
    }

    static select(cols = '*') {
        let 
            columns = [], 
            query = 'SELECT';
        switch(true) {
            case _.isArray(cols):
            case _.isString(cols):
                columns = _.flattenDepth([cols], Infinity);
                break;
            default: 
                throwErrorWrongArgs();
        }
        query += ' ' + columns.map(escapeIdentifiers).join(', ');
        const select = new Query(query, columns);
        select._operation = 'SELECT';
        return new Select(select);
    }

    static insert(table) {
        let query = new Query("INSERT INTO ");
        query._operation = "INSERT";
        switch(true) {
            case _.isString(table): 
                query._query += escapeIdentifiers(query._table = table) + " ";
                break;
            default: 
                throwErrorWrongArgs();
        }
        return new Insert(query);
    }

    static update(table) {
        let query = new Query('UPDATE ');
        query._operation = 'UPDATE';
        switch(true) {
            case _.isString(table): 
                query._table = table;
                break;
            default: 
                throwErrorWrongArgs();
        }
        query._query += escapeIdentifiers(table) + ' ';
        return new Update(query);
    }

    static delete(table) {
        let deleteFrom = new Delete(new Query(''));
        switch(true) {
            case _.isString(table):
                return deleteFrom.from(table);
            default: 
                return deleteFrom;
        }
    }

    /**
     *  @returns        Query instance | Where instance
     */
    where() {
        if(!this._where)
            return this._where = new Where(this);
        return this;
    }

    /**
     *  @returns        Query instance | Where instance
     */
    and() {
        if(this._where) {
            this._query += ' AND ';
            return this._where;
        } 
        return this;
    }

    /**
     *  @argument       arg1
     *  @type           number | { page: number, size: number }
     *  @returns        Query instance
     *  
     *  ----------------
     *  
     *  @argument       arg2
     *  @type           number
     *  @returns        Query instance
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
            case _.isNumber(this._size) && _.isNumber(this._page): 
                this._query += ` LIMIT ${ this._page * this._size + ',' + this._size }`;
        }
        return this;
    }

    /**
     *  @argument       col
     *  @type           string | Array<string>
     *  @returns        Query instance
     *  
     *  ----------------
     *  
     *  @argument       order
     *  @type           ORDER enum values | { sort: ORDER enum values }
     *  @returns        Query instance
     */
    sort(col, order) {
        let 
            column      = '', 
            sortOrder   = String((_.isObject(order) ? order.sort : order) || ORDER.ASC).toUpperCase();
        if(!_.includes(_.values(ORDER), sortOrder))
            throwErrorWrongArgs();
        switch(true) {
            case _.isArray(col):
                col = col.join(', ');
            case _.isString(col):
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
     *  @argument       col
     *  @type           string | Array<string>
     *  @returns        Query instance
     */
    sortAsc(col) {
        return this.sort(col, ORDER.ASC);
    }

    /**
     *  @argument       col
     *  @type           string | Array<string>
     *  @returns        Query instance
     */
    sortDesc(col) {
        return this.sort(col, ORDER.DESC);
    }

    /**
     *  @argument       arg
     *  @type           string | number | boolean | Array<string | number | boolean | Array<...>>
     *  @returns        
     */
    exec(arg) {
        let array = [];
        switch(true) {
            case _.isString(arg): 
            case _.isNumber(arg): 
            case _.isBoolean(arg): 
            case _.isArray(arg): 
                array = _.flattenDepth([arg], Infinity);
                break;
        }
        return execute(this, array);
    }

    /**
     *  @returns        string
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
     *  @argument       query
     *  @type           Query instance
     */
    constructor(query) {
        this._query = query;
    }

    /**
     *  @argument       table
     *  @type           string | number | boolean
     *  @returns        Query instance
     */
    from(table) {
        switch(true) {
            case _.isBoolean(table): 
            case _.isNumber(table): 
            case _.isString(table): 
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
     *  @argument       query
     *  @type           Query instance
     */
    constructor(query) {
        this._query = query;
        this._query._query += ' WHERE ';
    }

    /**
     *  @argument       col
     *  @type           string
     *  @returns        Statement instance
     */
    attr(col) {
        switch(true) {
            case _.isString(col): 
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
     *  @argument       query
     *  @type           Query instance
     */
    constructor(query) {
        this._query = query;
    }

    /**
     *  @argument       val
     *  @type           number | string | boolean
     *  @returns        Query instance
     */
    eq(val) {
        let value = '?';
        switch(true) {
            case _.isUndefined(val):
                break;
            case _.isNumber(val): 
            case _.isBoolean(val): 
                value = val;
                break;
            case _.isString(val): 
                value = connection.escape(String(val));
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` = ${ value }`;
        return this._query;
    }

    /**
     *  @argument       val
     *  @type           number | string | boolean
     *  @returns        Query instance
     */
    equals(val) {
        return this.eq(val);
    }

    /**
     *  @argument       val
     *  @type           number | string
     *  @returns        Query instance
     *  
     *  ----------------
     *  
     *  @argument       equal
     *  @type           boolean
     *  @returns        Query instance
     */
    gt(val, equal) {
        let value = '?';
        switch(true) {
            case _.isUndefined(val):
                break;
            case _.isString(val) && !Number.isNaN(val): 
            case _.isNumber(val): 
                value = connection.escape(val);
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` >${ equal ? '=' : '' } ${ value }`;
        return this._query;
    }

    /**
     *  @argument       val
     *  @type           number | string
     *  @returns        Query instance
     */
    gte(val) {
        return this.gt(val, true);
    }

    /**
     *  @argument       val
     *  @type           number | string
     *  @returns        Query instance
     *  
     *  ----------------
     *  
     *  @argument       equal
     *  @type           boolean
     *  @returns        Query instance
     */
    lt(val, equal) {
        let value = '?';
        switch(true) {
            case _.isUndefined(val):
                break;
            case _.isString(val) && !Number.isNaN(val): 
            case _.isNumber(val): 
                value = connection.escape(val);
                break;
            default: 
                throwErrorWrongArgs();
        }
        this._query._query += ` <${ equal ? '=' : '' } ${ value }`;
        return this._query;
    }

    /**
     *  @argument       val
     *  @type           number | string
     *  @returns        Query instance
     */
    lte(val) {
        return this.lt(val, true);
    }

    /**
     *  @argument       val
     *  @type           number | string | boolean
     *  @returns        Query instance
     */
    like(val) {
        let value = '?';
        switch(true) {
            case _.isUndefined(val):
                break;
            case _.isNumber(val): 
            case _.isBoolean(val): 
            case _.isString(val): 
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
     *  @argument       query
     *  @type           Query instance
     */
    constructor(query) {
        this._query = query;
    }

    /**
     *  @argument       columns
     *  @type           string | Array<string>
     *  @returns        Insert instance
     */
    cols(columns) {
        let cols = [];
        switch(true) {
            case _.isString(columns): 
                cols = columns.split(',');
                break;
            case _.isArray(columns): 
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
     *  @argument       columnValues
     *  @type           Array<any> (one array per row)
     *  @returns        Query instance
     */
    values(...columnValues) {
        const rows = columnValues.length
            ? columnValues.map(row => {
                if(!_.isArray(row))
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
    return _.isUndefined(val) ? '?' : connection.escape(val);
}
//////////////////////////////////////////////////////
class Update {

    /**
     *  @argument       query
     *  @type           Query instance
     */
    constructor(query) {
        this._query = query;
        this._query._query += 'SET ';
    }

    /**
     *  @argument       col
     *  @type           Array<{ column: string, value: any }> | string
     *  @returns        Query instance
     *  
     *  ---------------
     *  
     *  @argument       val
     *  @type           any
     *  @returns        Query instance
     */
    set(col, val) {
        let columns = [];
        switch(true) {
            case _.isString(col):
                columns = [
                    {
                        column: col, 
                        value:  setValue(val)
                    }
                ]; 
                break;
            case _.isObject(col): 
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
        this._query._query += columns.reduce((acc, item) => `${ acc ? acc + ', ' : '' }${ escapeIdentifiers(item.column) } = ${ item.value }`, null);
        return this._query;
    }
    
}
//////////////////////////////////////////////////////

// DELETE
//////////////////////////////////////////////////////
class Delete {

    /**
     *  @argument       query
     *  @type           Query instance
     */
    constructor(query) {
        this._query = query;
        this._query._query = 'DELETE FROM ';
        this._query._operation = 'DELETE';
    }

    /**
     *  @argument       table
     *  @type           string | number | boolean
     *  @returns        Query instance
     */
    from(table) {
        switch(true) {
            case _.isBoolean(table): 
            case _.isNumber(table): 
            case _.isString(table): 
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
