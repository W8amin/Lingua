import {assertProductionShell} from './production-shell.js';
// La préproduction possède ses propres clés et bases, sans toucher aux utilisateurs de main.
export const namespace=path=>/^\/Lingua-preprod(?:\/|$)/i.test(path)?'lingua-preprod:':/^\/Lingua-dev(?:\/|$)/i.test(path)?'lingua-dev:':'';
export const storageEnvironment=path=>({'lingua-dev:':'dev','lingua-preprod:':'preprod'}[namespace(path)]||'prod');
export const protectedIndexedPath=path=>storageEnvironment(path)!=='prod';
