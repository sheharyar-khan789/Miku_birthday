export interface AssetsManifest {
  photos: number[];
  video: boolean;
  backgroundPiano: boolean;
  personalVoice: boolean;
}

const DEFAULT_MANIFEST: AssetsManifest = {
  photos: [],
  video: false,
  backgroundPiano: false,
  personalVoice: false,
};

let manifestPromise: Promise<AssetsManifest> | null = null;

/**
 * Reads /assets/assets-manifest.json once per session so optional personal media
 * never triggers failing 404 requests when placeholder mode is active.
 */
export function getAssetsManifest(): Promise<AssetsManifest> {
  if (manifestPromise) return manifestPromise;

  manifestPromise = (async () => {
    try {
      const res = await fetch('/assets/assets-manifest.json', { cache: 'no-cache' });
      if (!res.ok) return DEFAULT_MANIFEST;
      const data = (await res.json()) as Partial<AssetsManifest>;
      return {
        photos: Array.isArray(data.photos)
          ? data.photos.filter((n): n is number => typeof n === 'number')
          : [],
        video: Boolean(data.video),
        backgroundPiano: Boolean(data.backgroundPiano),
        personalVoice: Boolean(data.personalVoice),
      };
    } catch {
      return DEFAULT_MANIFEST;
    }
  })();

  return manifestPromise;
}
