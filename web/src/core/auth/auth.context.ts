import { createContext } from 'react';

import type { AuthContextModel } from './models/auth-context.model';

/** React context populated by the application's authentication provider. */
export const AuthContext = createContext<AuthContextModel | null>(null);
