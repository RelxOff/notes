export function isValidItemName(name: string): boolean {
  // 1check for empty or whitespaces
  if (!name || name.trim().length === 0) {
    console.error("validation failed: name is empty");
    return false;
  }
  // check length
  if (name.length > 255) {
    console.error("validation failed: name exceeds 255 characters");
    return false;
  }
  // check for illegal characters because they could destroy/ irretate system
  const illegalChars = /[\\/:*?"<>|@]/;
  if (illegalChars.test(name)) {
    console.error("validation vailed: contains illegal characters");
    return false;
  }
  // check for reserved names
  if (isReservedName(name)) return false;

  return true;
}

function isReservedName(name: string): boolean {
  // list of reserved names (they could be troubeling if used)
  const forbidden = [
    "admin",
    "root",
    "system",
    "config",
    "bin",
    "body",
    "undefined",
    "null",
    "none",
  ];
  // return boolean
  return forbidden.includes(name.toLowerCase().trim());
}
