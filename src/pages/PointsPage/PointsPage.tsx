import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { CreateListingPage } from '../CreateListingPage/CreateListingPage.tsx';

import { getPoints } from '../../entities/collection-point/api.ts';
import type { PointExchangeType } from '../../entities/collection-point/types.ts';
import { listingCategoryOptions } from '../../entities/listing/constants.ts';

import { PointList } from '../../widgets/PointList/PointList.tsx';
import { PointMap } from '../../widgets/PointMap/PointMap.tsx';

import './PointsPage.css';

const exchangeTypeOptions: {
  value: PointExchangeType;
  label: string;
}[] = [
  { value: 'free', label: 'Бесплатно' },
  { value: 'points', label: 'За баллы' },
  { value: 'barter', label: 'Обмен' },
];

const allCategoryValues = listingCategoryOptions.map(
  (category) => category.value,
);

const allExchangeTypeValues = exchangeTypeOptions.map(
  (option) => option.value,
);

export function PointsPage() {

  const [searchParams, setSearchParams] = useSearchParams();

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const [pointIdFromUrl, setPointIdFromUrl] = useState<string | null>(
    () => searchParams.get('pointId'),
  );

  // Удаляем pointId из адресной строки после его сохранения в состоянии
  useEffect(() => {
    if (!searchParams.has('pointId')) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams);

    nextSearchParams.delete('pointId');

    setSearchParams(nextSearchParams, {
      replace: true,
    });
  }, [searchParams, setSearchParams]);

  const {
    data: points = [],
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['collection-points'],
    queryFn: getPoints,
  });

  // Поиск
  const [searchQuery, setSearchQuery] = useState('');

  // Выбранные в интерфейсе категории
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    () => [...allCategoryValues],
  );

  // Применённые категории
  const [appliedCategories, setAppliedCategories] = useState<string[]>(
    () => [...allCategoryValues],
  );

  // Выбранные в интерфейсе форматы обмена
  const [selectedExchangeTypes, setSelectedExchangeTypes] = useState<
    PointExchangeType[]
  >(() => [...allExchangeTypeValues]);

  // Применённые форматы обмена
  const [appliedExchangeTypes, setAppliedExchangeTypes] = useState<
    PointExchangeType[]
  >(() => [...allExchangeTypeValues]);

  // Проверка выбора всех категорий
  const allCategoriesSelected =
    allCategoryValues.length > 0 &&
    allCategoryValues.every((category) =>
      selectedCategories.includes(category),
    );

  // Проверка выбора всех форматов обмена
  const allExchangeTypesSelected =
    allExchangeTypeValues.length > 0 &&
    allExchangeTypeValues.every((exchangeType) =>
      selectedExchangeTypes.includes(exchangeType),
    );

  // Выбор или снятие всех категорий
  const handleToggleAllCategories = () => {
    setSelectedCategories(
      allCategoriesSelected ? [] : [...allCategoryValues],
    );
  };

  // Выбор или снятие всех форматов обмена
  const handleToggleAllExchangeTypes = () => {
    setSelectedExchangeTypes(
      allExchangeTypesSelected ? [] : [...allExchangeTypeValues],
    );
  };

  // Применение выбранных фильтров
  const handleApplyFilters = () => {
    setAppliedCategories([...selectedCategories]);
    setAppliedExchangeTypes([...selectedExchangeTypes]);

    clearPointIdFromUrl();
  };

  // Сброс фильтров к исходному состоянию
  const handleClearFilters = () => {
    const categories = [...allCategoryValues];
    const exchangeTypes = [...allExchangeTypeValues];

    setSelectedCategories(categories);
    setAppliedCategories(categories);

    setSelectedExchangeTypes(exchangeTypes);
    setAppliedExchangeTypes(exchangeTypes);

    clearPointIdFromUrl();
  };

  // Переключение между списком и картой
  const [viewMode, setViewMode] = useState<'list' | 'map'>('map');

  // Пункт, который нужно открыть на карте
  const [pointToOpenId, setPointToOpenId] = useState<string | null>(
    () => pointIdFromUrl,
  );

  // Открытие выбранного пункта на карте
  const handleOpenPointOnMap = (pointId: string) => {
    setPointToOpenId(pointId);
    setViewMode('map');
  };

  // Сбрасываем ID после того, как карта обработала выбор
  const handleInitialSelectionHandled = useCallback(() => {
    setPointToOpenId(null);
  }, []);

  // Сбрасываем выбранный пункт и удаляем его ID из URL
  function clearPointIdFromUrl() {
    setPointToOpenId(null);
    setPointIdFromUrl(null)

    if (!searchParams.has('pointId')) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams);

    nextSearchParams.delete('pointId');

    setSearchParams(nextSearchParams, {
      replace: true,
    });
  }

  const filteredPoints = useMemo(() => {
    const matchingPoints = points.filter((point) => {
      const searchValue = searchQuery.trim().toLowerCase();

      const matchesSearch = [
        point.city ?? '',
        point.name,
        point.address,
      ]
        .join(' ')
        .toLowerCase()
        .includes(searchValue);

      const matchesCategory =
        appliedCategories.length > 0 &&
        (point.categories?.some((category) =>
          appliedCategories.includes(category),
        ) ?? false);

      const matchesExchangeType =
        appliedExchangeTypes.length > 0 &&
        (point.exchangeTypes?.some((exchangeType) =>
          appliedExchangeTypes.includes(exchangeType),
        ) ?? false);

      return matchesSearch && matchesCategory && matchesExchangeType;
    });

    // При переходе из объявления принудительно добавляем
    // связанный пункт, даже если его скрывают фильтры.
    if (pointIdFromUrl) {
      const requestedPoint = points.find(
        (point) => String(point.id) === pointIdFromUrl,
      );

      if (
        requestedPoint &&
        !matchingPoints.some(
          (point) => point.id === requestedPoint.id,
        )
      ) {
        return [requestedPoint, ...matchingPoints];
      }
    }

    return matchingPoints;
  }, [
    points,
    searchQuery,
    appliedCategories,
    appliedExchangeTypes,
    pointIdFromUrl,
  ]);

  // Состояние загрузки
  if (isPending) {
    return (
      <section className="points-page">
        <h1>Пункты приёма</h1>

        <div className="points-status" role="status">
          <span className="points-loader" />
          <p>Загружаем пункты приёма...</p>
        </div>
      </section>
    );
  }

  // Состояние ошибки
  if (isError) {
    return (
      <section className="points-page">
        <h1>Пункты приёма</h1>

        <div className="points-status points-status--error" role="alert">
          <p>Не удалось загрузить пункты приёма.</p>

          <p className="points-error-message">
            {error instanceof Error
              ? error.message
              : 'Произошла неизвестная ошибка'}
          </p>

          <button
            className="points-retry-button"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            {isFetching ? 'Повторная загрузка...' : 'Попробовать снова'}
          </button>
        </div>
      </section>
    );
  }

  // Состояние пустого списка из API
  if (points.length === 0) {
    return (
      <section className="points-page">
        <h1>Пункты приёма</h1>

        <div className="points-status">
          <p>Пока нет доступных пунктов приёма.</p>
        </div>
      </section>
    );
  }

  // Основной интерфейс
  return (
    <section className="points-page">
      <div className="points-page__layout">
        <aside className="points-page__sidebar">
          {/* Поиск по городу, названию и адресу */}
          <div className="points-search">
            <svg
              className="points-search__icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle
                cx="10.8"
                cy="10.8"
                r="6.8"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M16 16L21 21"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>

            <input
              id="points-search"
              type="search"
              placeholder="Введите город..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Поиск по городу, названию или адресу"
            />
          </div>

          {/* Фильтры */}
          <div className="points-page__filters">
            <div className="points-page__sidebar-header">
              <h2>Фильтры</h2>
            </div>

            {/* Категории вещей */}
            <div className="points-filter">
              <h3 className="points-filter__title">
                Категории вещей
              </h3>

              <div className="points-filter__options">
                <button
                  type="button"
                  className={`points-filter__option points-filter__option--all ${
                    allCategoriesSelected
                      ? 'points-filter__option--checked'
                      : ''
                  }`}
                  aria-pressed={allCategoriesSelected}
                  onClick={handleToggleAllCategories}
                >
                  <span
                    className="points-filter__checkbox"
                    aria-hidden="true"
                  />
                  <span>Все</span>
                </button>

                {listingCategoryOptions.map((category) => {
                  const isChecked = selectedCategories.includes(
                    category.value,
                  );

                  return (
                    <label
                      key={category.value}
                      className={`points-filter__option ${
                        isChecked ? 'points-filter__option--checked' : ''
                      }`}
                      htmlFor={`point-category-${category.value}`}
                    >
                      <input
                        id={`point-category-${category.value}`}
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          setSelectedCategories((current) =>
                            current.includes(category.value)
                              ? current.filter(
                                  (item) => item !== category.value,
                                )
                              : [...current, category.value],
                          );
                        }}
                      />

                      <span
                        className="points-filter__checkbox"
                        aria-hidden="true"
                      />

                      <span>{category.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Формат обмена */}
            <div className="points-filter">
              <h3 className="points-filter__title">
                Формат обмена
              </h3>

              <div className="points-filter__options">
                <button
                  type="button"
                  className={`points-filter__option points-filter__option--all ${
                    allExchangeTypesSelected
                      ? 'points-filter__option--checked'
                      : ''
                  }`}
                  aria-pressed={allExchangeTypesSelected}
                  onClick={handleToggleAllExchangeTypes}
                >
                  <span
                    className="points-filter__checkbox"
                    aria-hidden="true"
                  />
                  <span>Все</span>
                </button>

                {exchangeTypeOptions.map((option) => {
                  const isChecked = selectedExchangeTypes.includes(
                    option.value,
                  );

                  return (
                    <label
                      key={option.value}
                      className={`points-filter__option ${
                        isChecked ? 'points-filter__option--checked' : ''
                      }`}
                      htmlFor={`point-exchange-${option.value}`}
                    >
                      <input
                        id={`point-exchange-${option.value}`}
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          setSelectedExchangeTypes((current) =>
                            current.includes(option.value)
                              ? current.filter(
                                  (item) => item !== option.value,
                                )
                              : [...current, option.value],
                          );
                        }}
                      />

                      <span
                        className="points-filter__checkbox"
                        aria-hidden="true"
                      />

                      <span>{option.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Кнопки фильтров */}
            <div className="points-filter__actions">
              <button
                type="button"
                className="points-filter__button points-filter__button--primary"
                onClick={handleApplyFilters}
              >
                Применить
              </button>

              <button
                type="button"
                className="points-filter__button points-filter__button--secondary"
                onClick={handleClearFilters}
              >
                Очистить фильтр
              </button>
            </div>
          </div>
        </aside>

        {/* Основная область */}
        <div className="points-page__results">
          {/* Информационный блок */}
          <div className="points-page__hero">
            <div className="points-page__hero-content">
              <span className="points-page__hero-label">
                Сеть пунктов «Добрый шкаф»
              </span>

              <h1>Интерактивная карта приёма и обмена вещей</h1>
            </div>

            <button
              type="button"
              className="points-page__hero-button"
              onClick={() => setIsCreateDialogOpen(true)}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M7 8V6.5a5 5 0 0 1 10 0V8"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  d="M5 8H19L20 21H4L5 8Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 11V13M15 11V13"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>

              <span>Сдать вещи</span>
            </button>
          </div>

          {/* Переключатель вида */}
          <div className="points-view-switch">
            <button
              type="button"
              className={`points-view-switch__button ${
                viewMode === 'map'
                  ? 'points-view-switch__button--active'
                  : ''
              }`}
              onClick={() => setViewMode('map')}
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M3.5 6.5L9 4.25L15 6.25L20.5 4.25V18L15 20L9 18L3.5 20V6.5Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 4.25V18M15 6.25V20"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
              </svg>

              <span>Карта пунктов</span>
            </button>

            <button
              type="button"
              className={`points-view-switch__button ${
                viewMode === 'list'
                  ? 'points-view-switch__button--active'
                  : ''
              }`}
              onClick={() => setViewMode('list')}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M5 6.5H20M5 12H20M5 17.5H20"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>

              <span>Список пунктов</span>
            </button>
          </div>

          {/* Заголовок результатов */}
          {viewMode === 'list' && (
            <div className="points-page__results-header">
              <h2>Пункты рядом</h2>

              <span className="points-count">
                Найдено: {filteredPoints.length}
              </span>
            </div>
          )}

          {/* Результаты фильтрации */}
          {filteredPoints.length > 0 ? (
            viewMode === 'list' ? (
              <PointList
                points={filteredPoints}
                onPointSelect={handleOpenPointOnMap}
              />
            ) : (
              <PointMap
                points={filteredPoints}
                initialSelectedPointId={pointToOpenId ?? pointIdFromUrl}
                onInitialSelectionHandled={handleInitialSelectionHandled}
              />
            )
          ) : (
            <div className="points-status">
              <p>По вашему запросу ничего не найдено.</p>
            </div>
          )}
        </div>
      </div>
      <CreateListingPage
        open={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
      />
    </section>
  );
}
