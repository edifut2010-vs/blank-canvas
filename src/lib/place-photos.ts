export type PlacePhotoInput = {
  name?: unknown;
  attributions?: unknown;
};

export type ResolvedPlacePhoto = {
  name: string;
  url: string;
  attributions: Array<{ displayName: string; uri?: string }>;
};

const PHOTO_MEDIA_URL = "https://connector-gateway.lovable.dev/google_maps/places/v1/";
const photoCache = new Map<string, ResolvedPlacePhoto | null>();

function attributions(value: unknown): ResolvedPlacePhoto["attributions"] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const attribution = item as Record<string, unknown>;
    const displayName = typeof attribution["displayName"] === "string" ? attribution["displayName"].trim() : "";
    if (!displayName) return [];
    const uri = typeof attribution["uri"] === "string" && attribution["uri"].startsWith("https://")
      ? attribution["uri"]
      : undefined;
    return [{ displayName, ...(uri ? { uri } : {}) }];
  });
}

/** Resolve at most four Places photos, on demand, without putting credentials in image URLs. */
export async function resolvePlacePhotos(
  value: unknown,
  connectionHeaders: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
): Promise<ResolvedPlacePhoto[]> {
  if (!Array.isArray(value)) return [];
  const photos = value.slice(0, 4) as PlacePhotoInput[];
  const resolved: ResolvedPlacePhoto[] = [];

  // Sequential requests deliberately cap concurrency and Google Maps usage.
  for (const photo of photos) {
    const name = typeof photo?.name === "string" ? photo.name.trim() : "";
    if (!/^places\/[^/]+\/photos\/[^/]+$/.test(name)) continue;
    if (photoCache.has(name)) {
      const cached = photoCache.get(name);
      if (cached) resolved.push(cached);
      continue;
    }

    try {
      const response = await fetchImpl(
        `${PHOTO_MEDIA_URL}${name}/media?maxWidthPx=1600&maxHeightPx=1200&skipHttpRedirect=true`,
        {
          method: "GET",
          headers: {
            Authorization: connectionHeaders["Authorization"] ?? "",
            "X-Connection-Api-Key": connectionHeaders["X-Connection-Api-Key"] ?? "",
          },
        },
      );
      const body: unknown = await response.json();
      const photoUri = response.ok && body && typeof body === "object"
        ? (body as Record<string, unknown>)["photoUri"]
        : undefined;
      if (typeof photoUri !== "string" || !photoUri.startsWith("https://")) {
        photoCache.set(name, null);
        continue;
      }
      const result = { name, url: photoUri, attributions: attributions(photo.attributions) };
      photoCache.set(name, result);
      resolved.push(result);
    } catch {
      // A photo failure must not prevent the rest of the website brief being generated.
      photoCache.set(name, null);
    }
  }

  if (photoCache.size > 200) {
    const oldest = photoCache.keys().next().value;
    if (oldest) photoCache.delete(oldest);
  }
  return resolved;
}
