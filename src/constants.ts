export const ORDER = {
    ASC:    'ASC', 
    DESC:   'DESC', 
} as const;

/** A sort order: `'ASC'` or `'DESC'`. */
export type Order = typeof ORDER[keyof typeof ORDER];
