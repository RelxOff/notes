export function removeLastExtension(text: string): string {
  const lastDotIndex = text.lastIndexOf(".");
  // no dot return the text
  if (lastDotIndex === -1) {
    return text;
  }
  // returns the text from character 0 until the character of the dot but the dot is not incuded
  return text.substring(0, lastDotIndex);
}
// without the dot
export function removeNameFromFromFileNameWithExt(text: string): string {
  const lastDotIndex = text.lastIndexOf(".");

  if (lastDotIndex === -1) {
    return "";
  }
  // returns the file extenstion starting one character after the dot until the absolute end of the string
  return text.substring(lastDotIndex);
}
