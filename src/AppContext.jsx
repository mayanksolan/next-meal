import { createContext, useContext } from 'react';

// What any screen may ask the app to do: open a sheet, or move to a week or month.
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
