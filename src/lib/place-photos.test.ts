import { describe, expect, it, vi } from "vitest";
import { resolvePlacePhotos } from "./place-photos";

const headers = { Authorization: "Bearer server-only", "X-Connection-Api-Key": "server-only" };

describe("Places photo resolution", () => {
  it("returns real photo URLs and preserves their attribution", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      photoUri: "https://lh3.googleusercontent.com/places/real-photo",
    }), { status: 200, headers: { "Content-Type": "application/json" } }));

    const result = await resolvePlacePhotos([{
      name: "places/test-business/photos/test-photo-1",
      attributions: [{ displayName: "Fotógrafo Teste", uri: "https://maps.google.com/contrib/1" }],
    }], headers, fetchMock);

    expect(result).toEqual([{
      name: "places/test-business/photos/test-photo-1",
      url: "https://lh3.googleusercontent.com/places/real-photo",
      attributions: [{ displayName: "Fotógrafo Teste", uri: "https://maps.google.com/contrib/1" }],
    }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://connector-gateway.lovable.dev/google_maps/places/v1/places/test-business/photos/test-photo-1/media?maxWidthPx=1600&maxHeightPx=1200&skipHttpRedirect=true",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("keeps credentials out of returned photo URLs", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      photoUri: "https://lh3.googleusercontent.com/places/public-photo-2",
    }), { status: 200 }));
    const result = await resolvePlacePhotos([
      { name: "places/test-business/photos/test-photo-2" },
    ], headers, fetchMock);
    expect(result[0]?.url).not.toContain("key=");
    expect(JSON.stringify(result)).not.toContain("server-only");
  });

  it("limits work to four photos and ignores failed media lookups", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("{}", { status: 403 }))
      .mockResolvedValue(new Response(JSON.stringify({
        photoUri: "https://lh3.googleusercontent.com/places/public-photo-3",
      }), { status: 200 }));
    const photos = Array.from({ length: 5 }, (_, index) => ({
      name: `places/test-business/photos/test-batch-${index}`,
    }));
    const result = await resolvePlacePhotos(photos, headers, fetchMock);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(result).toHaveLength(3);
  });
});
