export interface BunnyConfig {
  apiKey: string;
  streamApiKey: string;
  storageZone: string;
  region: string;
  cdnUrl: string;
  folder: string;
  libraryId: string;
  storageBaseUrl: string;
  streamBaseUrl: string;
}

export default () => ({
  bunny: {
    apiKey: process.env.BUNNY_STORAGE_ACCESS_KEY,
    streamApiKey: process.env.BUNNY_STREAM_ACCESS_KEY,
    storageZone: process.env.BUNNY_STORAGE_ZONE,
    region: process.env.BUNNY_REGION || 'sg',
    cdnUrl: process.env.BUNNY_STORAGE_PUBLIC_URL,
    folder: process.env.BUNNY_FOLDER_NAME || 'SOMRevision',
    libraryId: process.env.BUNNY_LIBRARY_ID,
    storageBaseUrl:
      process.env.BUNNY_STORAGE_BASE_URL || 'https://storage.bunnycdn.com',
    streamBaseUrl:
      process.env.BUNNY_STREAM_BASE_URL || 'https://video.bunnycdn.com/library',
  },
});
