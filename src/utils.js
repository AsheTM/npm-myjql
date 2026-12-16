import connection from 'mysql2';

// Type checks, with the behaviour of the lodash functions they replace.
export const isString    = val => typeof val === 'string';
export const isNumber    = val => typeof val === 'number';
export const isBoolean   = val => typeof val === 'boolean';
export const isArray     = Array.isArray;
export const isObject    = val => val !== null && (typeof val === 'object' || typeof val === 'function');
export const isUndefined = val => val === undefined;

// Escapes plain table and column names with backticks; keeps `*` and
// passes expressions (for example `COUNT(*)`) through unchanged.
export function escapeIdentifiers(names) {
    return String(names)
        .split(',')
        .map(name => name.trim())
        .map(name => /^[\w.]+$/.test(name) ? connection.escapeId(name) : name)
        .join(', ');
}

export function throwErrorWrongArgs() {
    throw new Error("Wrong args given !");
}

// A value given later to `exec()`; `toString()` prints it as `?`.
export const HOLE = Object.freeze({ toSqlString: () => '?' });

// Stores the value on the query and returns its `?` placeholder.
// No value stores a HOLE, filled by `exec()`.
export function bind(query, val) {
    query._values.push(isUndefined(val) ? HOLE : val);
    return '?';
}

// Builds `col = value` pairs from a column and a value, or from an object.
export function setPairs(query, col, val) {
    let columns = [];
    switch(true) {
        case isString(col):
            columns = [
                {
                    column: col, 
                    value:  bind(query, val)
                }
            ]; 
            break;
        case isObject(col): 
            for(let column in col) {
                columns.push({
                    column, 
                    value:  bind(query, col[column])
                });
            }
            break;
        default: 
            throwErrorWrongArgs();
    }
    return columns.map(item => `${ escapeIdentifiers(item.column) } = ${ item.value }`).join(', ');
}

// Emits a DeprecationWarning once per code and per process.
const warned = new Set();
export function deprecate(code, message) {
    if(warned.has(code)) 
        return;
    warned.add(code);
    process.emitWarning(message, 'DeprecationWarning', code);
}
