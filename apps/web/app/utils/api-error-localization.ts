/**
 * Present API failures in the active UI language. Server messages and status
 * remain unchanged; this module only selects safe client-facing display text.
 * The author's edited content is never mutated by an error translation.
 */
import type { AuthorInputCode } from '@eternalia/contracts';

const inputMessages = {
  'master-name-required': [400, 'apiMasterNameRequired'],
  'master-name-limit': [400, 'apiMasterNameLimit'],
  'invalid-tag-group': [400, 'apiInvalidTagGroup'],
  'invalid-division-kind': [400, 'apiInvalidDivisionKind'],
  'invalid-division-value': [400, 'apiInvalidDivisionValue'],
  'invalid-master-order': [400, 'apiInvalidMasterOrder'],
  'duplicate-master-name': [409, 'apiDuplicateMasterName'],
  'duplicate-tag-name': [409, 'apiDuplicateTagName'],
  'tag-rename-blocked': [409, 'apiTagRenameBlocked'],
  'tag-delete-blocked': [409, 'apiTagDeleteBlocked'],
  'tag-unavailable': [400, 'apiTagUnavailable'],
  'duplicate-memo-tag': [400, 'apiDuplicateMemoTag'],
  'memo-title-invalid': [400, 'apiMemoTitleInvalid'],
  'memo-body-invalid': [400, 'apiMemoBodyInvalid'],
  'preset-title-required': [400, 'apiPresetTitleRequired'],
  'preset-title-limit': [400, 'apiPresetTitleLimit'],
  'preset-count-limit': [400, 'apiPresetCountLimit'],
  'preset-body-limit': [400, 'apiPresetBodyLimit'],
  'word-class-invalid': [400, 'apiWordClassInvalid'],
  'word-class-unpublished': [400, 'apiWordClassUnpublished'],
  'word-class-in-use': [400, 'apiWordClassInUse'],
  'word-meaning-limit': [400, 'wordMeaningLimit'],
  'word-origin-limit': [400, 'wordOriginLimit'],
} as const satisfies Record<AuthorInputCode,readonly [400|409,string]>;

export type ApiErrorMessageKey =
  | typeof inputMessages[AuthorInputCode][1]
  | 'apiErrorInvalid'
  | 'apiErrorUnauthenticated'
  | 'apiErrorForbidden'
  | 'apiErrorNotFound'
  | 'apiErrorConflict'
  | 'apiErrorDuplicateSpelling';

type ApiPayload = { message?: unknown; code?: unknown; statusCode?: unknown };
type ApiFailure = { data?: unknown; status?: unknown; statusCode?: unknown };

function payload(error: unknown): { message?: unknown; code?: unknown; statusCode?: unknown } {
  if (!error || typeof error !== 'object') return {};
  const result = error as ApiFailure;
  if (!result.data || typeof result.data !== 'object' || Array.isArray(result.data)) return {};
  return result.data as ApiPayload;
}
function statusCode(error: unknown, data: ApiPayload): number | null {
  if (!error || typeof error !== 'object') return null;
  const failure = error as ApiFailure;
  const status = failure.statusCode ?? failure.status ?? data.statusCode;
  return typeof status === 'number' && Number.isInteger(status) ? status : null;
}
export function localizeApiError(
  error: unknown, language: string,
  t: (key: ApiErrorMessageKey) => string,
  fallback: string,
): string {
  const data = payload(error);
  if (language !== 'en') {
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (Array.isArray(data.message)) {
      const messages = data.message.filter(
        (value): value is string => typeof value === 'string' && !!value.trim(),
      );
      if (messages.length) return messages.join(' / ');
    }
    return fallback;
  }
  const key = messageKey(error, data);
  return key ? t(key) : fallback;
}
function messageKey(error: unknown, data: ApiPayload): ApiErrorMessageKey | null {
  if (data.code === 'duplicate-spelling') return 'apiErrorDuplicateSpelling';
  const status=statusCode(error,data);
  if (typeof data.code==='string' && Object.hasOwn(inputMessages,data.code)) {
    const [expected,key]=inputMessages[data.code as AuthorInputCode];
    if(status===expected)return key;
  }
  switch (status) {
    case 400: return 'apiErrorInvalid';
    case 401: return 'apiErrorUnauthenticated';
    case 403: return 'apiErrorForbidden';
    case 404: return 'apiErrorNotFound';
    case 409: return 'apiErrorConflict';
    default: return null;
  }
}

/** An absent response, request timeout or server failure does not establish
 * whether the mutation committed. Only an actual rejection is a known failure. */
export function localizeMutationError(
  error: unknown, language: string, t: (key: ApiErrorMessageKey) => string,
  rejected: string, unconfirmed: string,
): string {
  const data = payload(error);
  const status = statusCode(error, data);
  if (status === null || status === 408 || status < 400 || status >= 500) return unconfirmed;
  const key = messageKey(error, data);
  return localizeApiError(error, language, t, key ? t(key) : rejected);
}
