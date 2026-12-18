import { observeAdminChapterPreviewRead } from '../../../../../../apps/web/browser-acceptance/admin-chapter-preview-read-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeAdminChapterPreviewRead();}};}
