import streamifier from 'streamifier';
import { cloudinary } from '../providers/CloudinaryProvider';

export const uploadToCloudinary = (buffer: Buffer): Promise<string> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'avatars' },
      (error, result) => {
        if (error) return reject(error);
        if (result) resolve(result.secure_url);
      },
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

// Remove do Cloudinary uma imagem enviada por uploadToCloudinary, a partir da
// URL salva no perfil (…/upload/v123/avatars/abc.jpg -> "avatars/abc").
export async function deleteFromCloudinary(url: string): Promise<void> {
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
  if (!match) return;
  await cloudinary.uploader.destroy(match[1]);
}

// Carteira do CREF: upload privado ("authenticated"), só visível por URL
// assinada para o admin. Devolve o public_id, não uma URL pública.
export const uploadCrefCard = (buffer: Buffer): Promise<string> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'cref-cards', type: 'authenticated', resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        if (result) resolve(result.public_id);
      },
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

export function crefCardUrl(publicId: string): string {
  return cloudinary.url(publicId, { type: 'authenticated', sign_url: true, secure: true, resource_type: 'image' });
}

export async function deleteCrefCard(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId, { type: 'authenticated', resource_type: 'image' });
}
