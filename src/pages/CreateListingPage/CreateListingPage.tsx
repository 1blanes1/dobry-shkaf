import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

import { getPoints } from '../../entities/collection-point/api.ts';

import {
  createListing,
  createDraftListing,
  uploadListingImages,
} from '../../entities/listing/api.ts';

import type { ListingCondition } from '../../entities/listing/types.ts';

import {
  listingCategoryOptions,
  getListingSubcategoryOptions,
  listingConditionOptions,
} from '../../entities/listing/constants.ts';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import { ListingImageUpload } from '../../features/listing-image-upload/ListingImageUpload.tsx';

import {
  Controller,
  useForm,
  useWatch,
} from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
  listingSchema,
  type ListingFormInput,
  type ListingFormValues,
} from './listingSchema.ts';

import './CreateListingPage.css';

function isListingCondition (
  value: string,
): value is ListingCondition {
  return [
    'new-with-tag',
    'excellent',
    'good',
    'used',
  ].includes(value);
}

interface CreateListingPageProps {
  open?: boolean;
  onClose?: () => void;
}

export function CreateListingPage({
  open = true,
  onClose,
}: CreateListingPageProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user, isLoading: isAuthLoading } = useAuth();

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [draftError, setDraftError] = useState('');

  const {
    data: points = [],
    isPending: isPointsPending,
    isError: isPointsError,
  } = useQuery({
    queryKey: ['collection-points'],
    queryFn: getPoints,
  });

  const createListingMutation = useMutation({
    mutationFn: async (data: ListingFormValues) => {
      if (!user) {
        throw new Error('Для публикации объявления необходимо авторизоваться.');
      }

      const images = await uploadListingImages(imageFiles);

      return createListing({
        ...data,
        subcategory: data.subcategory || undefined,
        size: data.size || undefined,
        collectionPointId: data.collectionPointId || undefined,
        images,
        pointsCost:
          data.exchangeType === 'points'
            ? Number(data.pointsCost)
            : undefined,
        userId: user.id,
        status: 'active',
      });
    },

    onSuccess: async (newListing) => {
      await queryClient.invalidateQueries({
        queryKey: ['listings'],
      });

      onClose?.();

      navigate(`/listings/${newListing.id}`);
    },
  });

  const createDraftMutation = useMutation({
    mutationFn: async (data: ListingFormInput) => {
      if (!user) {
        throw new Error('Необходимо авторизоваться.');
      }

      const images = await uploadListingImages(imageFiles);

      const points = Number(data.pointsCost);

      const validPointsCost =
        data.exchangeType === 'points' &&
        Number.isInteger(points) &&
        points >= 1 &&
        points <= 100000
          ? points
          : undefined;

      return createDraftListing({
        title: data.title,
        description: data.description,
        category: data.category,
        subcategory: data.subcategory || undefined,
        size: data.size || undefined,
        condition: isListingCondition(data.condition)
          ? data.condition
          : undefined,
        images,
        exchangeType: data.exchangeType,
        pointsCost: validPointsCost,
        city: data.city,
        collectionPointId: data.collectionPointId || undefined,
        userId: user.id,
      });
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['listings'],
      });

      reset();
      setImageFiles([]);
      setDraftError('');

      onClose?.();

      if (!onClose) {
        navigate('/profile');
      }
    },
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    getValues,
    formState: { errors },
  } = useForm<ListingFormInput, unknown, ListingFormValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      subcategory: '',
      size: '',
      condition: '',
      city: '',
      collectionPointId: '',
      exchangeType: 'free',
      pointsCost: '',
    },
  });

  const selectedCategory = useWatch({
    control,
    name: 'category',
  });

  const selectedExchangeType = useWatch({
    control,
    name: 'exchangeType',
  });

  const handleSaveDraft = () => {
    const data = getValues();

    const hasContent = Boolean(
      data.title.trim() ||
      data.description.trim() ||
      data.category ||
      data.subcategory ||
      data.size?.trim() ||
      data.condition ||
      data.city.trim() ||
      data.collectionPointId ||
      data.pointsCost?.trim() ||
      imageFiles.length > 0
    );

    if (!hasContent) {
      setDraftError(
        'Добавьте хотя бы название, описание или фотографию, чтобы сохранить черновик.',
      );
      return;
    }

    setDraftError('');
    createDraftMutation.mutate(data);
  };

  const handleClose = () => {
    if (
      createListingMutation.isPending ||
      createDraftMutation.isPending
    ) {
      return;
    }

    reset();
    setImageFiles([]);
    createListingMutation.reset();

    createDraftMutation.reset();
    setDraftError('');

    if (onClose) {
      onClose();
    } else {
      navigate('/listings');
    }
  };

  const onSubmit = (data: ListingFormValues) => {
    createListingMutation.mutate(data);
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth={false}
      scroll="paper"
      className="create-listing-dialog"
      aria-labelledby="create-listing-dialog-title"
    >
      <DialogTitle
        id="create-listing-dialog-title"
        className="create-listing-dialog__title"
      >
        <span>Добавить товар</span>

        <IconButton
          className="create-listing-dialog__close"
          onClick={handleClose}
          disabled={
            createListingMutation.isPending ||
            createDraftMutation.isPending
          }
          aria-label="Закрыть окно"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 6L18 18M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </IconButton>
      </DialogTitle>

      <DialogContent className="create-listing-dialog__content">
        <Box
          component="form"
          id="create-listing-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <Stack
            className="create-listing-dialog__form"
            spacing={1.875}
          >
            <ListingImageUpload
              files={imageFiles}
              onChange={setImageFiles}
              disabled={
                createListingMutation.isPending ||
                createDraftMutation.isPending
              }
            />

            <TextField
              label="Название вещи"
              fullWidth
              {...register('title')}
              error={Boolean(errors.title)}
              helperText={errors.title?.message}
            />

            <TextField
              select
              label="Категория"
              defaultValue=""
              fullWidth
              {...register('category', {
                onChange: () => setValue('subcategory', ''),
              })}
              error={Boolean(errors.category)}
              helperText={errors.category?.message}
            >
              {listingCategoryOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            {selectedCategory &&
              getListingSubcategoryOptions(selectedCategory).length > 0 && (
                <TextField
                  select
                  label="Подкатегория"
                  defaultValue=""
                  fullWidth
                  {...register('subcategory')}
                >
                  <MenuItem value="">Не выбрана</MenuItem>

                  {getListingSubcategoryOptions(selectedCategory).map(
                    (subcategory) => (
                      <MenuItem key={subcategory} value={subcategory}>
                        {subcategory}
                      </MenuItem>
                    ),
                  )}
                </TextField>
              )}

            <TextField
              select
              label="Состояние вещи"
              defaultValue=""
              fullWidth
              {...register('condition')}
              error={Boolean(errors.condition)}
              helperText={errors.condition?.message}
            >
              {listingConditionOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Размер вещи"
              placeholder="Например, M, 42, 110–116"
              fullWidth
              {...register('size')}
              error={Boolean(errors.size)}
              helperText={errors.size?.message || 'Необязательно'}
            />

            <Controller
              name="city"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Город"
                  fullWidth
                  error={Boolean(errors.city)}
                  helperText={errors.city?.message}
                />
              )}
            />

            <Controller
              name="collectionPointId"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  name={field.name}
                  value={field.value ?? ''}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  label="Пункт приёма"
                  fullWidth
                  onChange={(event) => {
                    const pointId = String(event.target.value);

                    field.onChange(pointId);

                    const selectedPoint = points.find(
                      (point) => String(point.id) === pointId,
                    );

                    const city = selectedPoint?.city?.trim();

                    if (city) {
                      setValue('city', city, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    }
                  }}
                  helperText={
                    isPointsPending
                      ? 'Загружаем пункты приёма...'
                      : isPointsError
                        ? 'Не удалось загрузить список пунктов'
                        : 'Необязательно. Выбери пункт, в котором находится вещь.'
                  }
                  disabled={isPointsPending || isPointsError}
                >
                  <MenuItem value="">Не выбран</MenuItem>

                  {points.map((point) => (
                    <MenuItem key={point.id} value={point.id}>
                      {point.name} — {point.address}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <Controller
              name="exchangeType"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Формат передачи"
                  fullWidth
                  name={field.name}
                  value={field.value ?? 'free'}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  onChange={field.onChange}
                  error={Boolean(errors.exchangeType)}
                  helperText={errors.exchangeType?.message}
                >
                  <MenuItem value="free">Бесплатно</MenuItem>
                  <MenuItem value="points">За эко-баллы</MenuItem>
                  <MenuItem value="barter">Прямой обмен</MenuItem>
                </TextField>
              )}
            />

            {selectedExchangeType === 'points' && (
              <TextField
                label="Количество эко-баллов"
                type="number"
                fullWidth
                {...register('pointsCost')}
                error={Boolean(errors.pointsCost)}
                helperText={errors.pointsCost?.message}
              />
            )}

            {selectedExchangeType === 'barter' && (
              <Alert severity="info">
                Опиши в объявлении, какую вещь ты хотел бы получить взамен.
              </Alert>
            )}

            <TextField
              label="Описание"
              fullWidth
              multiline
              minRows={4}
              {...register('description')}
              error={Boolean(errors.description)}
              helperText={errors.description?.message}
            />

            {isAuthLoading ? (
              <Alert severity="info">
                Проверяем авторизацию...
              </Alert>
            ) : !user ? (
              <Alert severity="warning">
                Для публикации объявления необходимо войти через VK ID.
                Закройте это окно и авторизуйтесь через кнопку входа в шапке сайта.
              </Alert>
            ) : (
              <Alert severity="info">
                Объявление будет опубликовано от имени{' '}
                {`${user.firstName} ${user.lastName}`.trim()}.
              </Alert>
            )}

            {createListingMutation.isError && (
              <Alert severity="error">
                Не удалось создать объявление. Попробуйте ещё раз.
              </Alert>
            )}

            {draftError && (
              <Alert severity="warning">
                {draftError}
              </Alert>
            )}

            {createDraftMutation.isError && (
              <Alert severity="error">
                Не удалось сохранить черновик. Попробуйте ещё раз.
              </Alert>
            )}
          </Stack>
        </Box>
      </DialogContent>

      <DialogActions className="create-listing-dialog__actions">
        <Button
          type="button"
          variant="outlined"
          onClick={handleSaveDraft}
          disabled={
            createListingMutation.isPending ||
            createDraftMutation.isPending ||
            isAuthLoading ||
            !user
          }
        >
          {createDraftMutation.isPending
            ? 'Сохраняем...'
            : 'В черновики'}
        </Button>

        <Button
          type="submit"
          form="create-listing-form"
          variant="contained"
          disabled={
            createListingMutation.isPending ||
            createDraftMutation.isPending ||
            isAuthLoading ||
            !user
          }
        >
          {createListingMutation.isPending
            ? 'Публикуем...'
            : 'Опубликовать объявление'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
