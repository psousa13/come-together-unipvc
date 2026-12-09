function load(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Imagem inválida.'));
    };
    img.src = url;
  });
}

export const PHOTO_RATIO = 4 / 3;

export function loadImage(source) {
  if (typeof source !== 'string') return load(source);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Imagem inválida.'));
    img.src = source;
  });
}

function dims(img, rot) {
  return rot % 180 ? { w: img.height, h: img.width } : { w: img.width, h: img.height };
}

export function clampView(img, view, ratio) {
  const { w, h } = dims(img, view.rot);
  const H = 1 / ratio;
  const s = Math.max(1 / w, H / h) * view.zoom;
  const mx = Math.max(0, (w * s - 1) / 2);
  const my = Math.max(0, (h * s - H) / 2);
  return { ...view, x: Math.min(mx, Math.max(-mx, view.x)), y: Math.min(my, Math.max(-my, view.y)) };
}

export function paintCrop(ctx, img, view, outW, ratio) {
  const { w, h } = dims(img, view.rot);
  const H = 1 / ratio;
  const s = Math.max(1 / w, H / h) * view.zoom;
  ctx.setTransform(outW, 0, 0, outW, 0, 0);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 1, H);
  ctx.translate(0.5 + view.x, H / 2 + view.y);
  ctx.rotate((view.rot * Math.PI) / 180);
  ctx.scale(s, s);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
}

function crop(img, view, outW, ratio) {
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = Math.round(outW / ratio);
  paintCrop(canvas.getContext('2d'), img, view, outW, ratio);
  return canvas;
}

function encode(canvas, max, qualities) {
  for (const quality of qualities) {
    const data = canvas.toDataURL('image/jpeg', quality);
    if (data.length <= max) return data;
  }
  return null;
}

export function avatarFromCrop(img, view) {
  return crop(img, view, 256, 1).toDataURL('image/jpeg', 0.8);
}

export function communityFromCrop(img, view) {
  const steps = [0.8, 0.65, 0.5, 0.35];
  const avatar = encode(crop(img, view, 256, 1), 60000, steps);
  const thumb = encode(crop(img, view, 96, 1), 15000, steps);
  if (!avatar || !thumb) throw new Error('A imagem é demasiado grande. Escolhe outra.');
  return { avatar, thumb };
}

export function photoFromCrop(img, view) {
  const big = [0.82, 0.7, 0.55, 0.4];
  const data =
    encode(crop(img, view, 1280, PHOTO_RATIO), 380000, big) ||
    encode(crop(img, view, 900, PHOTO_RATIO), 380000, big);
  if (!data) throw new Error('A imagem é demasiado grande. Escolhe outra.');
  const small = [0.8, 0.65, 0.5, 0.35];
  const thumb =
    encode(crop(img, view, 320, PHOTO_RATIO), 60000, small) ||
    encode(crop(img, view, 200, PHOTO_RATIO), 60000, small);
  if (!thumb) throw new Error('A imagem é demasiado grande. Escolhe outra.');
  return { data, thumb };
}