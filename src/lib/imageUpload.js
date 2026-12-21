// Compresses and center-crops a selected image file into a small square JPEG data URL
// suitable for storing directly in Firestore without external storage setup.
const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB raw upload limit
const TARGET_SIZE = 360; // sharp for 1x-3x avatars while staying small
const MAX_DATA_URL_LENGTH = 160_000; // ~120 KB binary, well under Firestore 1 MB doc limit

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image. Try a JPG or PNG photo.'));
    img.src = src;
  });
}

export async function processAvatarFile(file) {
  if (!file) throw new Error('Please choose an image file.');
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image is too large. Please pick a photo smaller than 10 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) {
    throw new Error('Selected image appears empty. Please try another photo.');
  }

  // Center-crop to a square so avatars never look stretched or squished.
  const cropSide = Math.min(width, height);
  const sx = (width - cropSide) / 2;
  const sy = (height - cropSide) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE;
  canvas.height = TARGET_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process the image in this browser.');

  // Fill white behind transparent PNGs before converting to JPEG.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, TARGET_SIZE, TARGET_SIZE);

  // Step quality down only if needed to keep the stored photo compact.
  for (const quality of [0.84, 0.76, 0.68, 0.58]) {
    const out = canvas.toDataURL('image/jpeg', quality);
    if (out.length <= MAX_DATA_URL_LENGTH) return out;
  }
  return canvas.toDataURL('image/jpeg', 0.5);
}
