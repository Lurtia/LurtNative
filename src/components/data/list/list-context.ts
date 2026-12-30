import { createContext } from 'react';

/** Where a row sits in its section: the first one draws no line above itself. */
export const ListRowContext = createContext<{ first: boolean } | null>(null);
