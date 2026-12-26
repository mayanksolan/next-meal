import { useSyncExternalStore } from 'react';
import * as store from './store.js';
import { family } from './family.js';
import { language } from './language.js';
import { toast } from './save.js';
import { talk } from './talk/index.js';
import * as address from './route.js';

export const useHousehold = () => useSyncExternalStore(store.subscribe, store.get);
export const useFamily = () => useSyncExternalStore(family.subscribe, family.get);
export const useLanguage = () => useSyncExternalStore(language.subscribe, language.get);
export const useToast = () => useSyncExternalStore(toast.subscribe, toast.get);
export const useTalk = () => useSyncExternalStore(talk.subscribe, talk.get);
export const useRoute = () => useSyncExternalStore(address.subscribe, address.route);
