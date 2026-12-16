import { Alert, Share } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { buildShareMessage } from '@cinefolify/core/utils';

// ----------------------------------------------------------------------------
// Compartilhar review/teoria pelo menu nativo
// ----------------------------------------------------------------------------

export async function shareContent(source: Parameters<typeof buildShareMessage>[0]) {
  const { title, message, url } = buildShareMessage(source);
  try {
    // iOS usa `url` separado; no Android o link já vai no fim da mensagem
    await Share.share({ title, message, url }, { dialogTitle: title, subject: title });
  } catch {
    // usuário fechou o menu: nada a fazer
  }
}

// ----------------------------------------------------------------------------
// Base64 → ArrayBuffer (upload de imagem no Supabase Storage pelo RN)
// ----------------------------------------------------------------------------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = (() => {
  const t = new Uint8Array(256);
  for (let i = 0; i < B64.length; i++) t[B64.charCodeAt(i)] = i;
  return t;
})();

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/[^A-Za-z0-9+/]/g, '');
  const len = clean.length;
  const bytes = new Uint8Array(Math.floor((len * 3) / 4));
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const a = LOOKUP[clean.charCodeAt(i)];
    const b = LOOKUP[clean.charCodeAt(i + 1)];
    const c = LOOKUP[clean.charCodeAt(i + 2)];
    const d = LOOKUP[clean.charCodeAt(i + 3)];
    bytes[p++] = (a << 2) | (b >> 4);
    if (i + 2 < len) bytes[p++] = ((b & 15) << 4) | (c >> 2);
    if (i + 3 < len) bytes[p++] = ((c & 3) << 6) | d;
  }
  return bytes.buffer.slice(0, p);
}

/**
 * Abre a galeria com corte quadrado e devolve a imagem pronta para upload
 * (ArrayBuffer + content-type). null se a pessoa cancelar ou negar acesso.
 */
export async function pickAvatarImage(): Promise<{ data: ArrayBuffer; contentType: string; uri: string } | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Sem acesso às fotos', 'Libere o acesso às fotos nas configurações do aparelho para trocar o avatar.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
    base64: true,
  });
  if (result.canceled || !result.assets?.[0]?.base64) return null;
  const asset = result.assets[0];
  const contentType = asset.mimeType && /png|webp|jpe?g/.test(asset.mimeType) ? asset.mimeType : 'image/jpeg';
  // Mede o que vai subir (já cortado e comprimido), não a foto original
  const data = base64ToArrayBuffer(asset.base64!);
  if (data.byteLength > 2 * 1024 * 1024) {
    Alert.alert('Imagem grande demais', 'Mesmo comprimida, passou de 2 MB. Tente outra foto.');
    return null;
  }
  return { data, contentType, uri: asset.uri };
}

// ----------------------------------------------------------------------------
// Export / import de listas (arquivo JSON)
// ----------------------------------------------------------------------------

/** Grava o JSON no cache e abre o menu de compartilhar (salvar em Arquivos, Drive, email...). */
export async function shareJsonFile(fileName: string, data: unknown): Promise<boolean> {
  const uri = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(uri, JSON.stringify(data, null, 2), { encoding: FileSystem.EncodingType.UTF8 });
  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert('Não dá para compartilhar aqui', 'Este aparelho não tem um menu de compartilhamento disponível.');
    return false;
  }
  await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Exportar listas', UTI: 'public.json' });
  return true;
}

/** Abre o seletor de arquivos e devolve o texto do JSON escolhido. */
export async function pickJsonFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return FileSystem.readAsStringAsync(result.assets[0].uri, { encoding: FileSystem.EncodingType.UTF8 });
}
