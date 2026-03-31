import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

const SAF_URI_KEY = '@saf_directory_uri';

export type ScannedMovie = {
  folderName: string;
  fileName: string;
  fullPath: string;
  size: number;
  modifiedTime?: number;
};

const YTS_PATTERNS = [
  /YTS/i,
  /\[\d+p\]/i,
  /\(\d+p\)/i,
  /WEB-?DL/i,
  /Blu-?Ray/i,
  /\d{4}\s*\[/,
  /x264/i,
  /x265/i,
  /HEVC/i,
];

const VIDEO_EXTENSIONS = ['.mp4', '.mkv', '.avi', '.mov', '.webm', '.m4v'];

function isYTSFolder(folderName: string): boolean {
  return YTS_PATTERNS.some((pattern) => pattern.test(folderName));
}

function isVideoFile(fileName: string): boolean {
  const lowerName = fileName.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export async function getSavedDirectoryUri(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(SAF_URI_KEY);
  } catch {
    return null;
  }
}

export async function saveDirectoryUri(uri: string): Promise<void> {
  try {
    await AsyncStorage.setItem(SAF_URI_KEY, uri);
  } catch {
    // Silently fail
  }
}

export async function hasDirectoryAccess(): Promise<boolean> {
  const uri = await getSavedDirectoryUri();
  return uri !== null;
}

export async function requestDirectoryPermissions(): Promise<string | null> {
  try {
    const result = await (FileSystem as any).StorageAccessFramework.requestDirectoryPermissionsAsync();
    
    if (result.granted && result.directoryUri) {
      await saveDirectoryUri(result.directoryUri);
      return result.directoryUri;
    }
    
    return null;
  } catch (error) {
    console.error('[FileScanner] Error requesting directory permissions:', error);
    return null;
  }
}

async function scanDirectoryEnhanced(directoryUri: string): Promise<ScannedMovie[]> {
  const movies: ScannedMovie[] = [];

  try {
    const items = await (FileSystem as any).StorageAccessFramework.readDirectoryAsync(directoryUri);

    for (const item of items) {
      const itemPath = `${directoryUri}/${item}`;
      
      let isDir = false;
      try {
        await (FileSystem as any).StorageAccessFramework.readDirectoryAsync(itemPath);
        isDir = true;
      } catch {
        isDir = false;
      }

      if (isDir && isYTSFolder(item)) {
        try {
          const subItems = await (FileSystem as any).StorageAccessFramework.readDirectoryAsync(itemPath);
          
          for (const subItem of subItems) {
            if (isVideoFile(subItem)) {
              const videoPath = `${itemPath}/${subItem}`;
              
              movies.push({
                folderName: item,
                fileName: subItem,
                fullPath: videoPath,
                size: 0,
              });
              break;
            }
          }
        } catch {
          continue;
        }
      }
    }
  } catch (error) {
    console.error('[FileScanner] Error scanning directory:', error);
  }

  return movies;
}

export async function scanForMovies(): Promise<ScannedMovie[]> {
  const directoryUri = await getSavedDirectoryUri();
  
  if (!directoryUri) {
    throw new Error('No directory access granted. Please grant access first.');
  }

  const movies = await scanDirectoryEnhanced(directoryUri);
  return movies.sort((a, b) => a.folderName.localeCompare(b.folderName));
}

export async function clearDirectoryAccess(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SAF_URI_KEY);
  } catch {
    // Silently fail
  }
}
