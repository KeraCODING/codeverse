import { describe, expect, it } from "vitest";
import { storageUsage } from "./usage";
import { appendCapped } from "../../core/blackbox";

describe("state matrix / blackbox helpers", () => {
  it("groups storage by prefix and sorts by size", () => {
    expect(storageUsage([["gc.studio.view", "x".repeat(10)], ["gc.studio.session:C:/a", "y"], ["gc.mentor.history", "zz"]])).toEqual([["gc.studio", 94], ["gc.mentor", 38]]);
  });
  it("keeps only the newest entries", () => {
    expect(appendCapped([1, 2, 3], [4, 5], 4)).toEqual([2, 3, 4, 5]);
    expect(appendCapped([], [1], 4)).toEqual([1]);
  });
});
