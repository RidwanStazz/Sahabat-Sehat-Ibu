export const APP_LOGO_URL = '/src/assets/images/sahabat_gula_logo_1797906482660.jpg';
export const DEFAULT_IBU_AVATAR_URL = '/src/assets/images/ibu_avatar_1797650178982.jpg';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB before compression

export function validateImageFile(file: { type: string; size: number }): {
  valid: boolean;
  error?: string;
} {
  if (!file.type || !file.type.startsWith('image/')) {
    return { valid: false, error: 'Pilih file foto berformat JPG, PNG, atau WebP.' };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { valid: false, error: 'Ukuran foto terlalu besar (maksimal 10 MB).' };
  }
  return { valid: true };
}

export function computeSquareCrop(
  srcWidth: number,
  srcHeight: number,
): { sx: number; sy: number; size: number } {
  const size = Math.min(srcWidth, srcHeight);
  const sx = Math.max(0, Math.round((srcWidth - size) / 2));
  const sy = Math.max(0, Math.round((srcHeight - size) / 2));
  return { sx, sy, size };
}

/**
 * Resizes & center-crops an uploaded image file to a compact 320x320 JPEG data URL
 * so it stores cleanly inside offline localStorage without quota issues.
 */
export function processProfilePhotoFile(file: File, targetSize: number = 320): Promise<string> {
  const check = validateImageFile(file);
  if (!check.valid) {
    return Promise.reject(new Error(check.error ?? 'File foto tidak valid.'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('File foto kosong.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dapat dimuat.'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          const { sx, sy, size } = computeSquareCrop(img.width, img.height);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(img, sx, sy, size, size, 0, 0, targetSize, targetSize);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
