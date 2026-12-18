/** LG-05: each persisted meaning requires a class from the owning language's master. */
export function isRegisteredCreateWordPartOfSpeech(hasPart: boolean, registered: boolean): boolean {
  return hasPart && registered;
}
