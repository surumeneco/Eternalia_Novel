import * as domain from '../../../../../../packages/contracts/src/novel.ts';
import { observeRepublication } from '../../../../../../packages/contracts/exploratory/republication-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return observeRepublication(domain);} }; }
