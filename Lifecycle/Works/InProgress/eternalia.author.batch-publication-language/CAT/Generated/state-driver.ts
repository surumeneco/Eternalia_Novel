import { observeBatchPublicationLanguage } from '../../../../../../apps/web/browser-acceptance/batch-publication-language-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeBatchPublicationLanguage();} }; }
