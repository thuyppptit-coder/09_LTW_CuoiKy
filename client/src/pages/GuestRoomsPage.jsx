import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchRooms } from "../features/rooms/roomSlice";
import { useDebounce } from "../hooks/useDebounce";
import RoomCard from "../components/RoomCard";
import RoomFilterBar from "../components/RoomFilterBar";
import ContactForm from "../components/ContactForm";
import Pagination from "../components/Pagination";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import { RoomIcon, ContactIcon } from "../components/Icons";

const CARD_TONES = ["pink", "blue", "yellow"];

export default function GuestRoomsPage() {
    const dispatch = useDispatch();
    const { items: rooms, pagination, loading, error } = useSelector((state) => state.rooms);

    const [filters, setFilters] = useState({ minPrice: "", maxPrice: "", minArea: "", maxArea: "" });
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
        <div className="space-y-10">
            <section>
                <div className="mb-6">
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Phòng trọ đang trống</h1>
                    <p className="mt-1.5 text-sm opacity-70">
                        Lọc phòng theo mức giá và diện tích phù hợp nhu cầu của bạn.
                    </p>
                </div>

                <RoomFilterBar filters={filters} onChange={handleFilterChange} />

                {error && (
                    <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                        {error}
                    </p>
                )}

                {loading ? (
                    <Spinner />
                ) : rooms.length === 0 ? (
                    <EmptyState
                        icon={<RoomIcon className="h-6 w-6" />}
                        title="Không có phòng phù hợp."
                        description="Hãy thử nới lỏng khoảng giá hoặc diện tích để xem thêm lựa chọn."
                    />
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {rooms.map((room, index) => (
                            <RoomCard
                                key={room._id}
                                room={room}
                                tone={CARD_TONES[index % CARD_TONES.length]}
                            />
                        ))}
                    </div>
                )}

                <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
            </section>

            <section className="rounded-3xl bg-cream-card p-6 sm:p-8 dark:bg-slate-900">
                <div className="grid gap-8 lg:grid-cols-5 lg:items-start">
                    <div className="lg:col-span-2">
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-pastel-yellow text-ink dark:bg-yellow-300/70">
                            <ContactIcon className="h-6 w-6" />
                        </span>
                        <h2 className="mt-4 text-2xl font-bold tracking-tight">Để lại thông tin liên hệ</h2>
                        <p className="mt-2 text-sm opacity-75">
                            Cần tư vấn thêm hoặc đặt lịch xem phòng trực tiếp? Điền thông tin bên cạnh để chủ trọ liên hệ lại với bạn.
                        </p>
                    </div>
                    <div className="lg:col-span-3">
                        <ContactForm />
                    </div>
                </div>
            </section>
        </div>
    );
}
