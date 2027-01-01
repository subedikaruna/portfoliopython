import { createContext, useContext } from 'react';

/** { session, error, signIn(credential), signOut(), refresh() }; session is null until loaded. */
export const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);
