import {
  S3Client,
  ListBucketsCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  PutObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import type { S3Connection, S3Bucket, S3Object, ListObjectsResponse, S3ObjectMetadata } from "@/types";
import { getConnection } from "./connections";

export function createS3Client(connection: S3Connection): S3Client {
  return new S3Client({
    endpoint: connection.endpoint,
    region: connection.region,
    credentials: {
      accessKeyId: connection.accessKeyId,
      secretAccessKey: connection.secretAccessKey,
    },
    forcePathStyle: connection.forcePathStyle,
  });
}

async function getClient(connectionId: string): Promise<S3Client> {
  const conn = await getConnection(connectionId);
  if (!conn) throw new Error(`Connection ${connectionId} not found`);
  return createS3Client(conn);
}

export async function testConnection(connectionId: string): Promise<boolean> {
  const client = await getClient(connectionId);
  await client.send(new ListBucketsCommand({}));
  return true;
}

export async function listBuckets(connectionId: string): Promise<S3Bucket[]> {
  const client = await getClient(connectionId);
  const result = await client.send(new ListBucketsCommand({}));
  return (result.Buckets || []).map((b) => ({
    name: b.Name!,
    creationDate: b.CreationDate?.toISOString(),
  }));
}

export async function listObjects(
  connectionId: string,
  bucket: string,
  prefix: string = "",
  continuationToken?: string,
  maxKeys: number = 100
): Promise<ListObjectsResponse> {
  const client = await getClient(connectionId);
  const result = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      Delimiter: "/",
      MaxKeys: maxKeys,
      ContinuationToken: continuationToken,
    })
  );

  const folders: S3Object[] = (result.CommonPrefixes || []).map((p) => ({
    key: p.Prefix!,
    name: p.Prefix!.slice(prefix.length).replace(/\/$/, ""),
    isFolder: true,
  }));

  const files: S3Object[] = (result.Contents || [])
    .filter((obj) => obj.Key !== prefix) // exclude the folder marker itself
    .map((obj) => ({
      key: obj.Key!,
      name: obj.Key!.slice(prefix.length),
      isFolder: false,
      size: obj.Size,
      lastModified: obj.LastModified?.toISOString(),
      etag: obj.ETag,
      storageClass: obj.StorageClass,
    }));

  return {
    objects: [...folders, ...files],
    nextContinuationToken: result.NextContinuationToken,
    isTruncated: result.IsTruncated || false,
  };
}

export async function getPresignedUrl(
  connectionId: string,
  bucket: string,
  key: string,
  expiresIn: number = 3600
): Promise<string> {
  const client = await getClient(connectionId);
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn }
  );
}

export async function deleteObject(
  connectionId: string,
  bucket: string,
  key: string
): Promise<void> {
  const client = await getClient(connectionId);
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function deleteObjects(
  connectionId: string,
  bucket: string,
  keys: string[]
): Promise<void> {
  const client = await getClient(connectionId);
  // DeleteObjects supports max 1000 keys per request
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: batch.map((k) => ({ Key: k })),
          Quiet: true,
        },
      })
    );
  }
}

export async function uploadObject(
  connectionId: string,
  bucket: string,
  key: string,
  body: Buffer | Uint8Array | ReadableStream,
  contentType: string
): Promise<void> {
  const conn = await getConnection(connectionId);
  if (!conn) throw new Error(`Connection ${connectionId} not found`);
  const client = createS3Client(conn);

  const upload = new Upload({
    client,
    params: {
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    },
    queueSize: 4,
    partSize: 1024 * 1024 * 5, // 5MB parts
  });

  await upload.done();
}

export async function createFolder(
  connectionId: string,
  bucket: string,
  key: string
): Promise<void> {
  const client = await getClient(connectionId);
  const folderKey = key.endsWith("/") ? key : key + "/";
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: folderKey,
      Body: "",
      ContentType: "application/x-directory",
    })
  );
}

export async function headObject(
  connectionId: string,
  bucket: string,
  key: string
): Promise<S3ObjectMetadata> {
  const client = await getClient(connectionId);
  const result = await client.send(
    new HeadObjectCommand({ Bucket: bucket, Key: key })
  );
  return {
    contentType: result.ContentType || "application/octet-stream",
    contentLength: result.ContentLength || 0,
    lastModified: result.LastModified?.toISOString() || "",
    etag: result.ETag || "",
    metadata: result.Metadata || {},
  };
}

export async function listAllObjectKeys(
  connectionId: string,
  bucket: string,
  prefix: string
): Promise<string[]> {
  const client = await getClient(connectionId);
  const keys: string[] = [];
  let continuationToken: string | undefined;

  do {
    const result = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      })
    );
    for (const obj of result.Contents || []) {
      if (obj.Key) keys.push(obj.Key);
    }
    continuationToken = result.NextContinuationToken;
  } while (continuationToken);

  return keys;
}
