/** Stable reasons for rejected author input. No submitted text is included in a reason. */
export type AuthorInputCode =
  | 'master-name-required'
  | 'invalid-tag-group'
  | 'invalid-division-kind'
  | 'invalid-division-value'
  | 'invalid-master-order'
  | 'duplicate-master-name'
  | 'duplicate-tag-name'
  | 'tag-rename-blocked'
  | 'tag-delete-blocked'
  | 'tag-unavailable'
  | 'duplicate-memo-tag'
  | 'memo-title-invalid'
  | 'memo-body-invalid'
  | 'preset-title-required'
  | 'word-class-invalid'
  | 'word-class-unpublished'
  | 'word-class-in-use';


export function rejectAuthorInput(reason: AuthorInputCode, message:string): never {
  throw {code:'bad-request',reason,message};
}
