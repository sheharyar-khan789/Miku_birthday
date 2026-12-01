import { useEffect, useState } from 'react';
import { GALLERY_PHOTOS, type GalleryPhotoItem } from '../config/assets';
import { getAssetsManifest } from '../utils/assetsManifest';

/** Photos that really exist (listed in assets-manifest.json), preloaded for smooth playback. */
export function usePhotos(): GalleryPhotoItem[] {
  const [photos, setPhotos] = useState<GalleryPhotoItem[]>([]);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const manifest = await getAssetsManifest();
      const list = GALLERY_PHOTOS.filter((p) => manifest.photos.includes(p.id));
      list.forEach((p) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = p.src;
      });
      if (alive) setPhotos(list);
    })();
    return () => {
      alive = false;
    };
  }, []);
  return photos;
}

export const eyebrowOf = (slotLabel: string) => slotLabel.split('·')[1]?.trim() ?? slotLabel;

/** True once the hero photos are decoded, so the first screen never pops in half-loaded. */
export function usePreloadReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const decode = (src: string) =>
      new Promise<void>((res) => {
        const img = new Image();
        img.onload = () => res();
        img.onerror = () => res();
        img.src = src;
      });
    const urls = ['/assets/photos/home.jpg', '/assets/photos/miku-01.jpg', '/assets/photos/miku-02.jpg'];
    const done = Promise.all(urls.map(decode));
    const timeout = new Promise<void>((r) => window.setTimeout(r, 6000));
    void Promise.race([done, timeout]).then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}
