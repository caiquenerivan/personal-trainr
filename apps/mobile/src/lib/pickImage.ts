import * as ImagePicker from 'expo-image-picker';
import { showToast } from '../stores/toast';

export type PickedImage = { uri: string; name: string; type: string };

const MAX_BYTES = 5 * 1024 * 1024; // mesmo limite do servidor

// Foto da galeria ou da câmera, já comprimida em JPEG. null = cancelou ou
// sem permissão (o aviso aparece aqui mesmo).
export async function pickImage(source: 'camera' | 'library', options: { square?: boolean } = {}): Promise<PickedImage | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    showToast(source === 'camera' ? 'Permita o acesso à câmera nas configurações.' : 'Permita o acesso às fotos nas configurações.');
    return null;
  }

  const config: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 0.7,
    allowsEditing: !!options.square,
    aspect: options.square ? [1, 1] : undefined,
  };
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(config) : await ImagePicker.launchImageLibraryAsync(config);
  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  if (asset.fileSize && asset.fileSize > MAX_BYTES) {
    showToast('A foto passa de 5 MB. Tente outra.');
    return null;
  }
  const type = asset.mimeType ?? 'image/jpeg';
  return { uri: asset.uri, name: asset.fileName ?? `foto.${type.split('/')[1] ?? 'jpg'}`, type };
}
