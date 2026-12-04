import { readBouquet, type Bouquet } from "./schema";

/*
 * A bouquet squeezed into a few hundred characters, for links that work
 * without an account: JSON, deflated, then base64url. "z." marks deflated
 * data and "j." plain JSON for browsers without CompressionStream.
 */

function toBase64Url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

export async function packBouquet(b: Bouquet): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(b));
  if (typeof CompressionStream === "undefined") return `j.${toBase64Url(json)}`;
  return `z.${toBase64Url(await pipe(json, new CompressionStream("deflate-raw")))}`;
}

export async function unpackBouquet(packed: string): Promise<Bouquet | null> {
  try {
    const [kind, data] = [packed.slice(0, 2), packed.slice(2)];
    let bytes = fromBase64Url(data);
    if (kind === "z.") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    else if (kind !== "j.") return null;
    return readBouquet(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}
