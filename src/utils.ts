import connection from 'mysql2';
import type { Query } from './query.js';

// Type checks, with the behaviour of the lodash functions they replace.
export const isString    = (val: unknown): val is string => typeof val === 'string';
export const isNumber    = (val: unknown): val is number => typeof val === 'number';
export const isBoolean   = (val: unknown): val is boolean => typeof val === 'boolean';
export const isArray     = Array.isArray;
export const isObject    = (val: unknown): val is object => val !== null && (typeof val === 'object' || typeof val === 'function');
export const isUndefined = (val: unknown): val is undefined => val === undefined;

// Escapes plain table and column names with backticks; keeps `*` and
// passes expressions (for example `COUNT(*)`) through unchanged.
export function escapeIdentifiers(names: unknown): string {
    return String(names)
        .split(',')
        .map(name => name.trim())
        .map(name => /^[\w.]+$/.test(name) ? connection.escapeId(name) : name)
        .join(', ');
}

export function throwErrorWrongArgs(): never {
    throw new Error("Wrong args given !");
}

// A value given later to `exec()`; `toString()` prints it as `?`.
export const HOLE = Object.freeze({ toSqlString: () => '?' });

// Stores the value on the query and returns its `?` placeholder.
// No value stores a HOLE, filled by `exec()`.
export function bind(query: Query, val?: unknown): string {
    query._values.push(isUndefined(val) ? HOLE : val);
    return '?';
}

// Builds `col = value` pairs from a column and a value, or from an object.
export function setPairs(query: Query, col: string | Record<string, unknown>, val?: unknown): string {
    let columns: Array<{ column: string, value: string }> = [];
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
