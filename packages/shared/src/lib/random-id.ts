import { encodeBase64Url } from "./signing";

export function generateRandomId(byteLength: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  return encodeBase64Url(bytes);
}
