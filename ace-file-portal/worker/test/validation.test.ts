import { describe, expect, it } from "vitest";
import { cleanFilename, extensionOf, hasValidSignature, maxFileBytes } from "../src/index";

describe("filename validation", () => {
  it("keeps only the final path component", () => {
    expect(cleanFilename("../../revision notes.pdf")).toBe("revision notes.pdf");
  });

  it("rejects empty and unsafe filenames", () => {
    expect(cleanFilename(null)).toBeNull();
    expect(cleanFilename("")).toBeNull();
    expect(cleanFilename("..")).toBeNull();
  });

  it("detects file extensions without case sensitivity", () => {
    expect(extensionOf("BIOLOGY.PDF")).toBe("pdf");
    expect(extensionOf("notes")).toBe("");
  });
});

describe("file signature checks", () => {
  it("recognises a PDF header", () => {
    expect(hasValidSignature(new TextEncoder().encode("%PDF-1.7"), "pdf")).toBe(true);
    expect(hasValidSignature(new TextEncoder().encode("not a pdf"), "pdf")).toBe(false);
  });

  it("recognises PNG and JPEG signatures", () => {
    expect(hasValidSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "png")).toBe(true);
    expect(hasValidSignature(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), "jpeg")).toBe(true);
  });

  it("rejects binary content presented as plain text", () => {
    expect(hasValidSignature(new Uint8Array([0x41, 0x00, 0x42]), "text")).toBe(false);
  });
});

describe("upload size configuration", () => {
  it("uses the default 20 MiB cap when unset", () => {
    expect(maxFileBytes({})).toBe(20 * 1024 * 1024);
  });

  it("never allows configuration to exceed the hard cap", () => {
    expect(maxFileBytes({ MAX_FILE_BYTES: String(100 * 1024 * 1024) })).toBe(20 * 1024 * 1024);
  });

  it("allows a lower configured cap", () => {
    expect(maxFileBytes({ MAX_FILE_BYTES: "1048576" })).toBe(1048576);
  });
});
