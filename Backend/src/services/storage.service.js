const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');

const hasR2 = Boolean(
  process.env.R2_ACCOUNT_ID &&
  process.env.R2_ACCESS_KEY_ID &&
  process.env.R2_SECRET_ACCESS_KEY &&
  process.env.R2_BUCKET_NAME
);

const hasS3 = Boolean(
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY &&
  process.env.AWS_BUCKET_NAME
);

let s3Client = null;
let bucketName = null;

if (hasR2) {
  // Cloudflare R2 Client
  s3Client = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
  });
  bucketName = process.env.R2_BUCKET_NAME;
} else if (hasS3) {
  // AWS S3 Client
  s3Client = new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });
  bucketName = process.env.AWS_BUCKET_NAME;
}

// Local filesystem fallback directory
const LOCAL_STORAGE_DIR = path.resolve(__dirname, '../../uploads');
if (!hasR2 && !hasS3 && !fs.existsSync(LOCAL_STORAGE_DIR)) {
  fs.mkdirSync(LOCAL_STORAGE_DIR, { recursive: true });
}

/**
 * Generate a pre-signed upload URL for client-side direct upload
 * (or local upload endpoint if cloud storage credentials are not provided)
 */
const generatePresignedUploadUrl = async ({
  organizationId,
  companyId,
  fileName,
  mimeType,
  expiresIn = 900, // 15 minutes
}) => {
  const sanitizedName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageKey = `tenants/${organizationId}/${companyId || 'shared'}/${Date.now()}-${randomUUID()}-${sanitizedName}`;

  if (s3Client && bucketName) {
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: storageKey,
      ContentType: mimeType || 'application/octet-stream',
    });

    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn });
    return {
      storageProvider: hasR2 ? 'CLOUDFLARE_R2' : 'AWS_S3',
      storageKey,
      uploadUrl,
      expiresIn,
    };
  }

  // Local fallback
  return {
    storageProvider: 'LOCAL_STORAGE',
    storageKey,
    uploadUrl: `/api/v1/documents/local-upload/${encodeURIComponent(storageKey)}`,
    expiresIn,
  };
};

/**
 * Generate a pre-signed download / viewing URL for an uploaded file
 */
const generatePresignedDownloadUrl = async (storageKey, expiresIn = 3600) => {
  if (s3Client && bucketName) {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: storageKey,
    });

    const downloadUrl = await getSignedUrl(s3Client, command, { expiresIn });
    return { downloadUrl, storageProvider: hasR2 ? 'CLOUDFLARE_R2' : 'AWS_S3' };
  }

  // Local fallback
  return {
    downloadUrl: `/uploads/${storageKey}`,
    storageProvider: 'LOCAL_STORAGE',
  };
};

/**
 * Delete a file from object storage
 */
const deleteFile = async (storageKey) => {
  if (s3Client && bucketName) {
    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: storageKey,
    });
    await s3Client.send(command);
    return true;
  }

  const localPath = path.join(LOCAL_STORAGE_DIR, storageKey);
  if (fs.existsSync(localPath)) {
    fs.unlinkSync(localPath);
  }
  return true;
};

/**
 * Save a raw buffer into storage (S3/R2 or local filesystem)
 */
const saveFileBuffer = async (storageKey, buffer, mimeType = 'application/octet-stream') => {
  if (s3Client && bucketName) {
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: storageKey,
      Body: buffer,
      ContentType: mimeType,
    });
    await s3Client.send(command);
    return storageKey;
  }

  const localPath = path.join(LOCAL_STORAGE_DIR, storageKey);
  const dir = path.dirname(localPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(localPath, buffer);
  return storageKey;
};

/**
 * Retrieve raw buffer from storage (S3/R2 or local filesystem)
 */
const getFileBuffer = async (storageKey) => {
  if (s3Client && bucketName) {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: storageKey,
    });
    const response = await s3Client.send(command);
    const chunks = [];
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  const localPath = path.join(LOCAL_STORAGE_DIR, storageKey);
  if (!fs.existsSync(localPath)) {
    return null;
  }
  return fs.readFileSync(localPath);
};

module.exports = {
  generatePresignedUploadUrl,
  generatePresignedDownloadUrl,
  deleteFile,
  saveFileBuffer,
  getFileBuffer,
};

