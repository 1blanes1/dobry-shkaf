import { useState } from 'react';

import { Pagination } from '@mui/material';

import type { Listing } from '../../entities/listing/types.ts';
import { ListingCard } from './ListingCard/ListingCard.tsx';

import './ListingList.css';

interface ListingListProps {
  listings: Listing[];
}

const PAGE_SIZE = 9;

export function ListingList({ listings }: ListingListProps) {
  // Отслеживаем состав и порядок объявлений.
  const listingsKey = JSON.stringify(
    listings.map((listing) => listing.id),
  );

  const [pagination, setPagination] = useState({
    listingsKey,
    currentPage: 1,
  });

  // При изменении списка сбрасываем текущую страницу.
  if (pagination.listingsKey !== listingsKey) {
    setPagination({
      listingsKey,
      currentPage: 1,
    });
  }

  const currentPage = pagination.currentPage;
  const pageCount = Math.ceil(listings.length / PAGE_SIZE);

  const visibleListings = listings.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <div className="listings-list-wrapper">
      <div className="listings-list">
        {visibleListings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>

      {pageCount > 1 && (
        <div className="listings-pagination">
          <Pagination
            count={pageCount}
            page={currentPage}
            onChange={(_, page) =>
              setPagination((prev) => ({
                ...prev,
                currentPage: page,
              }))
            }
            siblingCount={1}
            boundaryCount={0}
            shape="rounded"
          />
        </div>
      )}
    </div>
  );
}