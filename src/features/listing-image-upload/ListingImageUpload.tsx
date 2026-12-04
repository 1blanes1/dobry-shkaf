
import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';

import {
  Alert,
  Box,
  Button,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';

import './ListingImageUpload.css';

interface ListingImageUploadProps {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}

interface ImagePreviewProps {
  file: File;
  onRemove: () => void;
  disabled?: boolean;
}

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

function ImagePreview({
  file,
  onRemove,
  disabled,
}: ImagePreviewProps) {
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };

    reader.readAsDataURL(file);

    return () => {
      reader.onload = null;

      if (reader.readyState === FileReader.LOADING) {
        reader.abort();
      }
    };
  }, [file]);

  return (
    <Box className="listing-image-upload__file">
      {previewUrl && (
        <img
          className="listing-image-upload__thumbnail"
          src={previewUrl}
          alt={file.name}
        />
      )}

      <Box className="listing-image-upload__file-info">
        <Typography
          className="listing-image-upload__file-name"
          title={file.name}
        >
          {file.name}
        </Typography>

        <Typography className="listing-image-upload__file-size">
          {(file.size / 1024 / 1024).toFixed(2)} МБ
        </Typography>
      </Box>

      <IconButton
        className="listing-image-upload__remove"
        aria-label={`Удалить фотографию ${file.name}`}
        disabled={disabled}
        onClick={onRemove}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 6L18 18M18 6L6 18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </IconButton>
    </Box>
  );
}

export function ListingImageUpload({
  files,
  onChange,
  disabled = false,
}: ListingImageUploadProps) {
  const [error, setError] = useState('');

  const handleFilesChange = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const selectedFiles = Array.from(
      event.currentTarget.files ?? [],
    );

    // Позволяем повторно выбрать тот же файл.
    event.currentTarget.value = '';

    if (selectedFiles.length === 0) {
      return;
    }

    const validTypeFiles = selectedFiles.filter((file) =>
      ALLOWED_TYPES.includes(file.type),
    );

    const validSizeFiles = validTypeFiles.filter(
      (file) => file.size <= MAX_FILE_SIZE,
    );

    const remainingSlots = MAX_IMAGES - files.length;

    const filesToAdd = validSizeFiles.slice(
      0,
      remainingSlots,
    );

    const errors: string[] = [];

    if (validTypeFiles.length !== selectedFiles.length) {
      errors.push('Допустимы только JPEG, PNG и WebP.');
    }

    if (validSizeFiles.length !== validTypeFiles.length) {
      errors.push(
        'Размер одной фотографии не должен превышать 5 МБ.',
      );
    }

    if (validSizeFiles.length > remainingSlots) {
      errors.push('Можно добавить не более пяти фотографий.');
    }

    if (filesToAdd.length > 0) {
      onChange([...files, ...filesToAdd]);
    }

    setError(errors.join(' '));
  };

  const handleRemove = (index: number) => {
    onChange(
      files.filter((_, fileIndex) => fileIndex !== index),
    );

    setError('');
  };

  return (
    <Stack className="listing-image-upload" spacing={1.5}>
      <Box className="listing-image-upload__heading">
        <Typography className="listing-image-upload__title">
          Фотографии вещи
        </Typography>

        <Typography className="listing-image-upload__description">
          Добавьте до пяти фотографий вашей вещи.
        </Typography>
      </Box>

      <Box className="listing-image-upload__dropzone">
        <svg
          className="listing-image-upload__cloud-icon"
          width="48"
          height="48"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M14 34H33C38 34 41 30.5 41 26C41 21.8 37.8 18.5 33.5 18.1C32.4 11.8 27.8 8 21.8 8C15.5 8 11 12.5 10.4 18.4C6.5 19.1 4 22.1 4 26C4 30.6 7.5 34 14 34Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M23 39V23M23 23L17 29M23 23L29 29"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <Box className="listing-image-upload__dropzone-text">
          <Typography className="listing-image-upload__dropzone-title">
            Добавьте фотографии
          </Typography>

          <Typography className="listing-image-upload__dropzone-hint">
            JPEG, PNG или WebP · до 5 МБ
          </Typography>
        </Box>

        <Button
          component="label"
          variant="outlined"
          className="listing-image-upload__select-button"
          disabled={disabled || files.length >= MAX_IMAGES}
        >
          Выбрать файлы

          <input
            type="file"
            hidden
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFilesChange}
          />
        </Button>
      </Box>

      <Typography className="listing-image-upload__counter">
        Добавлено фотографий: {files.length}/{MAX_IMAGES}
      </Typography>

      {error && (
        <Alert severity="warning">
          {error}
        </Alert>
      )}

      {files.length > 0 && (
        <Stack
          className="listing-image-upload__files"
          spacing={1}
        >
          {files.map((file, index) => (
            <ImagePreview
              key={`${file.name}-${file.lastModified}-${index}`}
              file={file}
              disabled={disabled}
              onRemove={() => handleRemove(index)}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
