import { describe, expect, it } from "vitest";
import { jpegToPdf } from "./pdf";

describe("PDF order sheet", () => {
  // a stand-in for JPEG bytes: the PDF only wraps them
  const fake = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 0xff, 0xd9]);
  const pdf = jpegToPdf(fake, 1080, 2400);
  const text = new TextDecoder("latin1").decode(pdf);

  it("is a one-page A4 PDF with the image in it", () => {
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("/MediaBox [0 0 595.28 841.89]");
    expect(text).toContain("/Filter /DCTDecode /Length 10");
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  });

  it("points the cross-reference table at every object", () => {
    const xrefAt = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(xrefAt, xrefAt + 4)).toBe("xref");
    const entries = [...text.slice(xrefAt).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(entries).toHaveLength(5);
    entries.forEach((offset, i) => expect(text.slice(offset, offset + 8)).toBe(`${i + 1} 0 obj\n`));
  });
});
