// Uploads tutor profile photos directly to Cloudinary using an unsigned upload preset,
// and returns an optimized face-centered CDN URL ready to store in Firestore.
const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB upload limit
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const CLOUDINARY_FOLDER = 'findmytutor/tutors';

function optimizeCloudinaryUrl(secureUrl) {
  if (!secureUrl || !secureUrl.includes('/image/upload/')) return secureUrl;
  return secureUrl.replace(
    '/image/upload/',
    '/image/upload/c_fill,g_face,w_500,h_500,q_auto,f_auto/'
  );
}

export async function processAvatarFile(file) {
  if (!file) throw new Error('Please choose an image file.');
  if (!file.type || !ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Please select a JPG, PNG, WebP, or GIF image.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image is too large. Please pick a photo smaller than 10 MB.');
  }

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.'
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', CLOUDINARY_FOLDER);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: 'POST', body: formData }
  );

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.secure_url) {
    const reason = payload?.error?.message || 'Upload failed. Please try again.';
    throw new Error(reason);
  }

  return optimizeCloudinaryUrl(payload.secure_url);
}
