export interface S3Connection {
  id: string;
  name: string;
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface S3ConnectionMasked extends Omit<S3Connection, "secretAccessKey"> {
  secretAccessKey: string; // masked, only last 4 chars shown
}

export interface ConnectionsStore {
  connections: S3Connection[];
}

export interface S3Bucket {
  name: string;
  creationDate?: string;
}

export interface S3Object {
  key: string;
  name: string;
  isFolder: boolean;
  size?: number;
  lastModified?: string;
  etag?: string;
  storageClass?: string;
}

export interface S3ObjectMetadata {
  contentType: string;
  contentLength: number;
  lastModified: string;
  etag: string;
  metadata: Record<string, string>;
}

export interface ListObjectsResponse {
  objects: S3Object[];
  nextContinuationToken?: string;
  isTruncated: boolean;
}

export interface HealthStatus {
  connectionId: string;
  status: "healthy" | "unhealthy" | "unknown";
  errorMessage?: string;
  checkedAt?: string;
}

export interface Favorite {
  id: number;
  connectionId: string;
  bucket: string;
  prefix: string;
  label?: string;
  createdAt: string;
}

export interface RecentFile {
  id: number;
  connectionId: string;
  bucket: string;
  objectKey: string;
  objectName: string;
  action: "preview" | "download";
  accessedAt: string;
}

export interface BucketAnalytics {
  totalSize: number;
  objectCount: number;
  typeBreakdown: { category: string; count: number; size: number }[];
  largestFiles: { key: string; name: string; size: number; lastModified?: string }[];
}

export interface AnalyticsSnapshot {
  id: number;
  connectionId: string;
  bucket: string;
  totalSize: number;
  objectCount: number;
  snapshotAt: string;
}

export interface AnalyticsScanProgress {
  status: "idle" | "scanning" | "complete" | "error";
  scannedObjects: number;
  totalSize: number;
  error?: string;
}

export interface ShareUrlResponse {
  url: string;
  expiresAt: string;
  expiresIn: number;
}

export interface BrowserTab {
  id: string;
  connectionId: string;
  bucket: string;
  prefix: string;
  label: string;
}
