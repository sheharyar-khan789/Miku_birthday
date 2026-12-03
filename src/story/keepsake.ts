import { BIRTHDAY_META, SECTION_KEEPSAKE } from '../config/birthdayContent';

const load = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });

/** Draws a 1080×1920 story-sized birthday card and shares or downloads it. */
export async function saveKeepsakeCard(photoSrc: string) {
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  await document.fonts?.ready;

  ctx.fillStyle = '#0d070b';
  ctx.fillRect(0, 0, W, H);

  // photo, cover-fit into the top part
  try {
    const img = await load(photoSrc);
    const boxH = H * 0.72;
    const s = Math.max(W / img.width, boxH / img.height);
    const iw = img.width * s;
    const ih = img.height * s;
    ctx.drawImage(img, (W - iw) / 2, (boxH - ih) * 0.3, iw, ih);
  } catch {
    /* card still works without the photo */
  }

  let g = ctx.createLinearGradient(0, H * 0.35, 0, H * 0.75);
  g.addColorStop(0, 'rgba(13,7,11,0)');
  g.addColorStop(1, 'rgba(13,7,11,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.35, W, H * 0.4);
  ctx.fillStyle = '#0d070b';
  ctx.fillRect(0, H * 0.75, W, H * 0.25);
  g = ctx.createLinearGradient(0, 0, 0, 260);
  g.addColorStop(0, 'rgba(13,7,11,.65)');
  g.addColorStop(1, 'rgba(13,7,11,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 260);

  // gold frame
  ctx.strokeStyle = 'rgba(232,194,122,.7)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.textAlign = 'center';
  // date pill (readable over any photo)
  ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
  const dateTxt = spaced(BIRTHDAY_META.birthdayDate.toUpperCase());
  const pw = ctx.measureText(dateTxt).width + 80;
  ctx.fillStyle = 'rgba(13,7,11,.6)';
  ctx.beginPath();
  ctx.roundRect?.((W - pw) / 2, 92, pw, 70, 35);
  ctx.fill();
  ctx.fillStyle = '#e8c27a';
  ctx.fillText(dateTxt, W / 2, 138);

  ctx.fillStyle = '#fff6ee';
  ctx.font = '600 118px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Happy Birthday,', W / 2, H * 0.73);
  ctx.fillStyle = '#ffd6e2';
  ctx.font = 'italic 600 150px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${BIRTHDAY_META.recipientFullName}!`, W / 2, H * 0.73 + 165);

  ctx.fillStyle = 'rgba(255,246,238,.75)';
  ctx.font = 'italic 500 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(SECTION_KEEPSAKE.cardLine, W / 2, H * 0.73 + 270);

  ctx.fillStyle = '#e8c27a';
  ctx.font = '600 64px "Caveat", cursive';
  ctx.fillText(`With warm wishes, ${BIRTHDAY_META.senderName} ❤️`, W / 2, H - 150);

  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.92));
  if (!blob) return;
  const file = new File([blob], `happy-birthday-${BIRTHDAY_META.recipientNickname.toLowerCase()}.jpg`, { type: 'image/jpeg' });

  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: BIRTHDAY_META.projectTitle });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const spaced = (s: string) => s.split('').join(' ');
