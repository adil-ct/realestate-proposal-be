import path from 'path';
import AWS from 'aws-sdk';
import multer from 'multer';
import multerS3 from 'multer-s3-transform';
import sharp from 'sharp';

export const s3 = new AWS.S3();

export const UploadS3 = ({ bucketName }) => {
  return multer({
    storage: multerS3({
      s3: s3,
      bucket: bucketName,
      contentType: multerS3.AUTO_CONTENT_TYPE,
      metadata: (req, file, cb) => {
        cb(null, { fieldName: file.fieldname });
      },
      key: (req, file, cb) => {
        const pathExtension = path.extname(file.originalname);
        const fullPath = `${file.fieldname}/${file.originalname.replace(pathExtension, '')}-${Date.now()}${pathExtension}`;
        cb(null, fullPath);
      },
      shouldTransform: function (req, file, cb) {
        cb(null, /^image/i.test(file.mimetype));
      },
      transforms: [
        {
          id: 'toWebp',
          key: (req, file, cb) => {
            const pathExtension = path.extname(file.originalname);
            const fullPath = `${file.fieldname}/${file.originalname.replace(pathExtension, '')}-${Date.now()}.webp`;
            cb(null, fullPath);
          },
          transform: function (req, file, cb) {
            cb(null, sharp().webp());
          },
        },
      ],
    }),
  });
};

export function S3ExtractMeta(files) {
  const result = {};
  for (const key in files) {
    // Fetch uploaded file information
    const FILE = [];
    for (let fileIndex = 0; fileIndex < files[key].length; fileIndex++) {
      const file = files[key][fileIndex];
      const metaSource = file.transforms ? file.transforms[0] : file;
      if (metaSource) {
        metaSource.mimetype = metaSource.mimetype ?? 'image/webp';
        const contentType = file.mimetype ?? 'unknown';
        FILE.push({
          contentType,
          key: metaSource.key,
          url: metaSource.location,
          size: metaSource.size,
        });
      }
    }
    result[key] = FILE;
  }
  return result;
}

export async function S3DeleteFiles({ bucketName, files }) {
  const Objects = [];
  files.forEach((file) => {
    const metaSource = file.transforms ? file.transforms[0] : file;
    if (metaSource) {
      Objects.push({
        Key: metaSource.key,
      });
    }
  });

  if (Objects.length)
    await s3
      .deleteObjects({
        Bucket: bucketName,
        Delete: {
          Objects,
        },
      })
      .promise();
}
