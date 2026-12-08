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
  Typography,
} from '@mui/material';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';

import {
  getListingById,
  updateListing,
} from '../../entities/listing/api.ts';

import type {
  Listing,
  UpdateListingDto,
} from '../../entities/listing/types.ts';

import {
  listingCategoryOptions,
  getListingSubcategoryOptions,
  listingConditionOptions,
} from '../../entities/listing/constants.ts';

import { getPoints } from '../../entities/collection-point/api.ts';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import {
  listingSchema,
  type ListingFormInput,
  type ListingFormValues,
} from '../CreateListingPage/listingSchema.ts';

import './EditListingPage.css';

function isListingCondition(
  value: string | undefined,
): value is NonNullable<Listing['condition']> {
  return [
    'new-with-tag',
    'excellent',
    'good',
    'used',
  ].includes(value ?? '');
}

export function EditListingPage() {
  const { id } = useParams<{ id: string }>();

  const { user, isLoading: isAuthLoading } = useAuth();

  const {
    data: listing,
    isPending,
    isError,
  } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => getListingById(id!),
    enabled: Boolean(id && user),
  });

  if (isAuthLoading) {
    return <p>Проверяем авторизацию...</p>;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (isPending) {
    return <p>Загружаем объявление...</p>;
  }

  if (isError || !listing) {
    return (
      <section>
        <h1>Объявление не найдено</h1>
        <Link to="/listings">Вернуться к объявлениям</Link>
      </section>
    );
  }

  if (listing.userId !== user.id) {
    return (
      <section>
        <Alert severity="error">
          У вас нет доступа к редактированию этого объявления.
        </Alert>

        <Button component={Link} to="/listings">
          Вернуться к объявлениям
        </Button>
      </section>
    );
  }

  if (listing.status === 'completed') {
    return (
      <section>
        <Alert severity="info">
          Завершённое объявление нельзя редактировать.
          Сначала опубликуйте его снова.
        </Alert>

        <Button
          component={Link}
          to="/profile/listings?tab=completed"
          sx={{ mt: 2 }}
        >
          Вернуться к завершённым объявлениям
        </Button>
      </section>
    );
  }

  return <EditListingForm listing={listing} />;
}

interface EditListingFormProps {
  listing: Listing;
}

function EditListingForm({ listing }: EditListingFormProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const locationState = location.state as {
    backgroundLocation?: unknown;
  } | null;

  const isModal = Boolean(locationState?.backgroundLocation);

  const {
    data: points = [],
    isPending: isPointsPending,
    isError: isPointsError,
  } = useQuery({
    queryKey: ['collection-points'],
    queryFn: getPoints,
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ListingFormInput, unknown, ListingFormValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      title: listing.title,
      description: listing.description,
      category: listing.category,
      subcategory: listing.subcategory ?? '',
      size: listing.size ?? '',
      condition: listing.condition ?? '',
      city: listing.city,
      collectionPointId: listing.collectionPointId ?? '',
      exchangeType: listing.exchangeType ?? 'free',
      pointsCost: listing.pointsCost?.toString() ?? '',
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

  const availableSubcategories =
    getListingSubcategoryOptions(selectedCategory);

  const updateMutation = useMutation({
    mutationFn: (data: UpdateListingDto) =>
      updateListing(listing.id, data),

    onSuccess: async (updatedListing) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['listings'],
        }),

        queryClient.invalidateQueries({
          queryKey: ['my-listings'],
        }),

        queryClient.invalidateQueries({
          queryKey: ['listing', listing.id],
        }),
      ]);

      if (isModal) {
        navigate(-1);
        return;
      }

      if (updatedListing.status === 'draft') {
        navigate('/profile/listings?tab=drafts');
        return;
      }

      if (listing.status === 'draft') {
        navigate('/profile/listings?tab=active');
        return;
      }

      navigate('/profile/listings?tab=active');
    },
  });

  const onSubmit = (data: ListingFormValues) => {
    const updateData: UpdateListingDto = {
      title: data.title,
      description: data.description,
      category: data.category,
      subcategory: data.subcategory || undefined,
      size: data.size || undefined,
      condition: data.condition,
      city: data.city,
      collectionPointId: data.collectionPointId || undefined,
      exchangeType: data.exchangeType,
      pointsCost:
        data.exchangeType === 'points'
          ? Number(data.pointsCost)
          : undefined,
      ...(listing.status === 'draft' ? { status: 'active' } : {}),
    };

    updateMutation.mutate(updateData);
  };

  const handleSaveDraft = () => {
    const data = getValues();

    const updateData: UpdateListingDto = {
      title: data.title?.trim() ?? '',
      description: data.description?.trim() ?? '',
      category: data.category ?? '',
      subcategory: data.subcategory || undefined,
      size: data.size?.trim() || undefined,
      condition: isListingCondition(data.condition)
        ? data.condition
        : undefined,
      city: data.city?.trim() ?? '',
      collectionPointId: data.collectionPointId || undefined,
      exchangeType: data.exchangeType || 'free',
      pointsCost:
        data.exchangeType === 'points' &&
        Number.isInteger(Number(data.pointsCost)) &&
        Number(data.pointsCost) > 0 &&
        Number(data.pointsCost) <= 100000
          ? Number(data.pointsCost)
          : undefined,
      status: 'draft',
    };

    updateMutation.mutate(updateData);
  };

  const handleClose = () => {
    if (updateMutation.isPending) {
      return;
    }

    if (isModal) {
      navigate(-1);
      return;
    }

    if (listing.status === 'draft') {
      navigate('/profile/listings?tab=drafts');
      return;
    }

    navigate('/profile/listings?tab=active');
  };

  const listingImages = listing.images ?? [];

  return (
    <Dialog
      open
      onClose={handleClose}
      fullWidth
      maxWidth={false}
      scroll="paper"
      className="edit-listing-dialog"
      aria-labelledby="edit-listing-dialog-title"
    >
      <DialogTitle
        id="edit-listing-dialog-title"
        className="edit-listing-dialog__title"
      >
        <span>Редактирование объявления</span>

        <IconButton
          className="edit-listing-dialog__close"
          onClick={handleClose}
          disabled={updateMutation.isPending}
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

      <DialogContent className="edit-listing-dialog__content">
        <Box
          component="form"
          id="edit-listing-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <Stack
            className="edit-listing-dialog__form"
            spacing={1.875}
          >
            <Box className="edit-listing-dialog__images">
              <Typography className="edit-listing-dialog__images-title">
                Фотографии объявления
              </Typography>

              {listingImages.length > 0 ? (
                <Stack
                  direction="row"
                  className="edit-listing-dialog__images-list"
                >
                  {listingImages.map((image, index) => (
                    <Box
                      key={`${image}-${index}`}
                      component="img"
                      src={image}
                      alt={`Фотография ${index + 1}`}
                      className="edit-listing-dialog__image"
                    />
                  ))}
                </Stack>
              ) : (
                <Typography className="edit-listing-dialog__images-empty">
                  Фотографии не добавлены.
                </Typography>
              )}

              <Typography className="edit-listing-dialog__images-note">
                Изменение фотографий добавим отдельно.
              </Typography>
            </Box>

            <TextField
              label="Название вещи"
              fullWidth
              {...register('title')}
              error={Boolean(errors.title)}
              helperText={errors.title?.message}
            />

            <Controller
              name="category"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Категория"
                  fullWidth
                  error={Boolean(errors.category)}
                  helperText={errors.category?.message}
                  onChange={(event) => {
                    field.onChange(event);
                    setValue('subcategory', '');
                  }}
                >
                  {listingCategoryOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            {availableSubcategories.length > 0 && (
              <Controller
                name="subcategory"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="Подкатегория"
                    fullWidth
                  >
                    <MenuItem value="">Не выбрана</MenuItem>

                    {availableSubcategories.map((subcategory) => (
                      <MenuItem key={subcategory} value={subcategory}>
                        {subcategory}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            )}

            <Controller
              name="condition"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Состояние вещи"
                  fullWidth
                  error={Boolean(errors.condition)}
                  helperText={errors.condition?.message}
                >
                  {listingConditionOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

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
                  {...field}
                  select
                  label="Формат передачи"
                  fullWidth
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

            {updateMutation.isError && (
              <Alert severity="error">
                Не удалось сохранить изменения. Попробуйте ещё раз.
              </Alert>
            )}
          </Stack>
        </Box>
      </DialogContent>

      <DialogActions className="edit-listing-dialog__actions">
        <Button
          type="button"
          variant="outlined"
          onClick={handleClose}
          disabled={updateMutation.isPending}
        >
          Отмена
        </Button>

        {listing.status === 'draft' && (
          <Button
            type="button"
            variant="outlined"
            onClick={handleSaveDraft}
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending
              ? 'Сохраняем...'
              : 'Сохранить черновик'}
          </Button>
        )}

        <Button
          type="submit"
          form="edit-listing-form"
          variant="contained"
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending
            ? 'Сохраняем...'
            : listing.status === 'draft'
              ? 'Опубликовать'
              : 'Сохранить изменения'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}