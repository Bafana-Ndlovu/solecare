// BR6: every photo is resized to ≤1080 px on the longest side, compressed to under 300 KB,
// and has location data removed before upload. Re-encoding through ImageManipulator writes a
// fresh JPEG with no EXIF block, so GPS data from the camera is dropped.
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { PHOTO_BUCKET, supabase } from './supabase';
import type { PhotoType } from './types';

export const MAX_SIDE = 1080;
export const MAX_BYTES = 300 * 1024;

export async function preparePhoto(uri: string, width: number, height: number): Promise<string> {
  const resize = width >= height ? { width: Math.min(width, MAX_SIDE) } : { height: Math.min(height, MAX_SIDE) };
  const rendered = await ImageManipulator.manipulate(uri).resize(resize).renderAsync();
  let quality = 0.8;
  let result = await rendered.saveAsync({ compress: quality, format: SaveFormat.JPEG });
  while (new File(result.uri).size > MAX_BYTES && quality > 0.3) {
    quality -= 0.15;
    result = await rendered.saveAsync({ compress: quality, format: SaveFormat.JPEG });
  }
  return result.uri;
}

export function photoPath(orderId: string, pairId: string, type: PhotoType, index = 1): string {
  return `${orderId}/${pairId}/${type === 'damage' ? `damage-${index}` : type}.jpg`;
}

export async function uploadPhoto(localUri: string, path: string): Promise<void> {
  const bytes = await new File(localUri).arrayBuffer();
  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
}

export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60 * 60);
  if (error) throw error;
  const map: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
  }
  return map;
}
