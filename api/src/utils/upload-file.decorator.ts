/* eslint-disable prettier/prettier */
import { applyDecorators, UseInterceptors } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

export function UploadFile(fields: { name: string; maxCount?: number }[]) {
  return applyDecorators(
    UseInterceptors(
      FileFieldsInterceptor(
        fields.map((field) => ({
          name: field.name,
          maxCount: field.maxCount || 1,
        })),
        {
          storage: memoryStorage(),
          fileFilter: (req, file, cb) => {
            // You can add file type validation here if needed
            cb(null, true);
          },
        },
      ),
    ),
  );
}
