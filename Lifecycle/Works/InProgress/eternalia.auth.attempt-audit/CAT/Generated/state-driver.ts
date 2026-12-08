import { observeAuthAttemptAudit } from '../../../../../../apps/api/http-acceptance/auth-attempt-audit-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeAuthAttemptAudit();}};}
