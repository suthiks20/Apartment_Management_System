const fp = require("fastify-plugin");
const { Storage } = require("@google-cloud/storage");

module.exports = fp(async function cloudBucketPlugin(fastify) {
  const bucketName  = process.env.GCS_BUCKET_NAME;
  const projectId   = process.env.GCS_PROJECT_ID;
  const clientEmail = process.env.GCS_CLIENT_EMAIL;
  const privateKey  = (process.env.GCS_PRIVATE_KEY || "")
                        .replace(/\\n/g, "\n");
  const folder      = process.env.GCS_FOLDER || "complaints";

  if (!bucketName || !projectId || !clientEmail || !privateKey) {
    fastify.log.warn(
      "cloudBucket: GCS env vars missing — plugin not active, uploads will return 503"
    );
    return;
  }

  const storage = new Storage({
    projectId,
    credentials: {
      client_email: clientEmail,
      private_key:  privateKey,
    },
  });

  const bucket = storage.bucket(bucketName);

  fastify.decorate("cloudBucket", {
    async uploadFile(buffer, fileName, mimeType) {
      const dest = `${folder}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}-${fileName}`;

      const file = bucket.file(dest);

      await file.save(buffer, {
        metadata:  { contentType: mimeType },
        resumable: false,
      });

      return `https://storage.googleapis.com/${bucketName}/${dest}`;
    },
  });

  fastify.log.info("cloudBucket plugin registered ✓");
});
