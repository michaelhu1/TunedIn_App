import { describe, expect, it } from "vitest";
import { connectPath, connectRoute, parseListeningService } from "./listening-service";

describe("parseListeningService", () => {
  it("accepts the three answers", () => {
    expect(parseListeningService("apple")).toBe("apple");
    expect(parseListeningService("spotify")).toBe("spotify");
    expect(parseListeningService("other")).toBe("other");
  });

  it("rejects everything else", () => {
    for (const bad of ["choose", "", "Apple", "https://evil.example", undefined, null, 3, ["apple"]]) {
      expect(parseListeningService(bad)).toBeNull();
    }
  });
});

describe("connectRoute", () => {
  const base = { appleEnabled: true, lastfmConnected: false, appleConnected: false };

  it("sends Spotify and other services through Last.fm", () => {
    expect(connectRoute({ ...base, service: "spotify" })).toBe("lastfm");
    expect(connectRoute({ ...base, service: "other", via: "direct" })).toBe("lastfm");
  });

  it("offers Apple Music directly by default", () => {
    expect(connectRoute({ ...base, service: "apple" })).toBe("apple-direct");
  });

  it("lets an Apple Music listener choose Last.fm", () => {
    expect(connectRoute({ ...base, service: "apple", via: "lastfm" })).toBe("lastfm");
  });

  it("falls back to Last.fm when the server has no Apple keys", () => {
    expect(connectRoute({ ...base, service: "apple", appleEnabled: false })).toBe("lastfm");
    expect(connectRoute({ ...base, service: "apple", appleEnabled: false, via: "direct" })).toBe("lastfm");
  });

  it("keeps someone who already connected Last.fm on that path unless they ask to switch", () => {
    expect(connectRoute({ ...base, service: "apple", lastfmConnected: true })).toBe("lastfm");
    expect(connectRoute({ ...base, service: "apple", lastfmConnected: true, via: "direct" })).toBe("apple-direct");
  });

  it("always shows the Apple Music card to someone connected to it", () => {
    expect(connectRoute({ ...base, service: "apple", appleConnected: true, appleEnabled: false, via: "lastfm" })).toBe("apple-direct");
  });
});

describe("connectPath", () => {
  it("builds the address", () => {
    expect(connectPath(null)).toBe("/connect");
    expect(connectPath("spotify")).toBe("/connect?on=spotify");
    expect(connectPath("apple", { via: "lastfm" })).toBe("/connect?on=apple&via=lastfm");
    expect(connectPath(null, { lastfm: "failed" })).toBe("/connect?lastfm=failed");
  });
});
