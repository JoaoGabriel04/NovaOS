/** Virtual File System (VFS) persisted in SQLite through the NestJS API. */

export type FsNodeType = 'FILE' | 'FOLDER';

export interface FsNode {
  id: string;
  parentId: string | null;
  ownerId: string;
  name: string;
  type: FsNodeType;
  /** MIME type for files; null for folders. */
  mimeType: string | null;
  /** Size in bytes (0 for folders; computed lazily for usage stats). */
  size: number;
  /** Soft delete = Recycle Bin. */
  trashed: boolean;
  trashedAt: string | null;
  /** Original parent before trashing, so "Restore" works. */
  trashedFromId: string | null;
  starred: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FsNodeWithChildren extends FsNode {
  children: FsNode[];
}

/** Well-known root folders created for every user on first boot. */
export const KNOWN_FOLDERS = [
  'Desktop',
  'Documents',
  'Downloads',
  'Music',
  'Pictures',
  'Videos',
] as const;

export type KnownFolder = (typeof KNOWN_FOLDERS)[number];

export interface StorageUsage {
  totalBytes: number;
  usedBytes: number;
  byCategory: Record<string, number>;
}
