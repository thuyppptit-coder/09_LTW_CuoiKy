import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchRooms } from '../features/rooms/roomSlice';
import { useDebounce } from '../hooks/useDebounce';
import RoomCard from '../components/RoomCard';
import RoomFilterBar from '../components/RoomFilterBar';
import ContactForm from '../components/ContactForm';
import Pagination from '../components/Pagination';

export default function GuestRoomsPage() {
  const dispatch = useDispatch();
  const { items: rooms, pagination, loading, error } = useSelector((state) => state.rooms);

  const [filters, setFilters] = useState({ minPrice: '', maxPrice: '', minArea: '', maxArea: '' });
  const [page, setPage] = useState(1);
  const debounced = useDebounce(filters, 400);

  useEffect(() => {
    dispatch(fetchRooms({ ...debounced, page, limit: 6 }));
  }, [dispatch, debounced, page]);

  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  return (
    <div>
      <section>
        <h2 className="mb-4 text-2xl font-bold">Phòng trọ đang trống</h2>
        <RoomFilterBar filters={filters} onChange={handleFilterChange} />

        {error && <p className="mb-3 text-red-600">{error}</p>}
        {loading ? (
          <p>Đang tải...</p>
        ) : rooms.length === 0 ? (
          <p className="text-gray-500">Không có phòng phù hợp.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <RoomCard key={room._id} room={room} />
            ))}
          </div>
        )}

        <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
      </section>

      <section className="mt-10 border-t border-gray-200 pt-6 dark:border-gray-700">
        <h2 className="mb-3 text-xl font-semibold">Để lại thông tin liên hệ</h2>
        <ContactForm />
      </section>
    </div>
  );
}