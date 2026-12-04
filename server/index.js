
import jsonServer from 'json-server';
import multer from 'multer';

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);

const projectDirectory = path.resolve(currentDirectory, '..');

const dbFile = path.join(projectDirectory, 'db.json');
const publicDirectory = path.join(projectDirectory, 'public');
const uploadsDirectory = path.join(publicDirectory, 'uploads');

// Создаём папку для фотографий, если её ещё нет.
fs.mkdirSync(uploadsDirectory, {
  recursive: true,
});

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const extensionByMimeType = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

// Настройка хранения фотографий.
const storage = multer.diskStorage({
  destination: (_request, _file, callback) => {
    callback(null, uploadsDirectory);
  },

  filename: (_request, file, callback) => {
    const extension = extensionByMimeType[file.mimetype];

    callback(
      null,
      `${Date.now()}-${randomUUID()}${extension}`,
    );
  },
});

const upload = multer({
  storage,

  limits: {
    files: MAX_IMAGES,
    fileSize: MAX_FILE_SIZE,
  },

  fileFilter: (_request, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      callback(
        new Error('Допустимы только JPEG, PNG и WebP.'),
      );

      return;
    }

    callback(null, true);
  },
});

// Создаём сервер.
const server = jsonServer.create();

// Оставляем стандартные middleware json-server:
// CORS, обработку JSON и раздачу статических файлов.
const middlewares = jsonServer.defaults({
  static: publicDirectory,
});

server.use(middlewares);

// Обработчик загрузки фотографий.
server.post('/uploads', (request, response) => {
  upload.array('files', MAX_IMAGES)(
    request,
    response,
    (error) => {
      if (error) {
        let message = error.message || 'Не удалось загрузить фотографии.';

        if (error instanceof multer.MulterError) {
          if (error.code === 'LIMIT_FILE_SIZE') {
            message = 'Размер одной фотографии не должен превышать 5 МБ.';
          }

          if (
            error.code === 'LIMIT_FILE_COUNT' ||
            error.code === 'LIMIT_UNEXPECTED_FILE'
          ) {
            message = 'Можно добавить не более пяти фотографий.';
          }
        }

        response.status(400).json({ message });

        return;
      }

      const uploadedFiles = Array.isArray(request.files)
        ? request.files
        : [];

      if (uploadedFiles.length === 0) {
        response.status(400).json({
          message: 'Не выбраны фотографии для загрузки.',
        });

        return;
      }

      const serverAddress =
        `${request.protocol}://${request.get('host')}`;

      const urls = uploadedFiles.map(
        (file) =>
          `${serverAddress}/uploads/${file.filename}`,
      );

      response.status(201).json({ urls });
    },
  );
});

// Сохраняем стандартные REST-маршруты json-server.
const router = jsonServer.router(dbFile);

server.use(router);

const PORT = Number(process.env.PORT || 3001);

server.listen(PORT, () => {
  console.log(`API server started: http://localhost:${PORT}`);
});
