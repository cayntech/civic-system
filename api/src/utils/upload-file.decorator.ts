/* eslint-disable prettier/prettier */
import { applyDecorators, UseInterceptors } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

export interface UploadFileOptions {
  limits?: {
    fileSize?: number;
  };
  fileFilter?: (
    req: Express.Request,
    file: Express.Multer.File,
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => void;
}

export function UploadFile(
  fields: { name: string; maxCount?: number }[],
  options: UploadFileOptions = {},
) {
  return applyDecorators(
    UseInterceptors(
      FileFieldsInterceptor(
        fields.map((field) => ({
          name: field.name,
          maxCount: field.maxCount || 1,
        })),
        {
          storage: memoryStorage(),
          limits: options.limits,
          fileFilter:
            options.fileFilter ??
            ((req, file, cb) => {
              cb(null, true);
            }),
        },
      ),
    ),
  );
}
