import { afterEach, describe, expect, it, vi } from "vitest";

import { readJSON, writeJSON } from "@/lib/storage";

afterEach(() => vi.restoreAllMocks());

describe("storage", () => {
  it("round-trips a value", () => {
    writeJSON("k", { a: 1 });
    expect(readJSON("k", null)).toEqual({ a: 1 });
  });
  it("falls back to memory when localStorage throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(writeJSON("m", [1])).toBe(false);
    expect(readJSON("m", [])).toEqual([1]);
  });
  it("returns the fallback for corrupted data", () => {
    localStorage.setItem("revision-pompiers:v1:bad", "{oops");
    expect(readJSON("bad", "fb")).toBe("fb");
  });
});
