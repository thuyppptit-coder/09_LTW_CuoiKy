import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchRooms } from "../features/rooms/roomSlice";
import { useDebounce } from "../hooks/useDebounce";
import useFetch from "../hooks/useFetch";
import RoomCard from "../components/RoomCard";
import RoomFilterBar from "../components/RoomFilterBar";
import ContactForm from "../components/ContactForm";
import Pagination from "../components/Pagination";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import { RoomIcon, ContactIcon } from "../components/Icons";

const CARD_TONES = ["pink", "blue", "yellow"];
const validateFilters = ({ minPrice, maxPrice, minArea, maxArea }) => ({
    price: minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice)
        ? "Giá từ không được lớn hơn giá đến"
        : "",
    area: minArea !== "" && maxArea !== "" && Number(minArea) > Number(maxArea)
        ? "Diện tích từ không được lớn hơn diện tích đến"
        : "",
});

export default function GuestRoomsPage() {
    const dispatch = useDispatch();
    const { items: rooms, pagination, loading, error } = useSelector((state) => state.rooms);

    const [filters, setFilters] = useState({
        minPrice: "",
        maxPrice: "",
        minArea: "",
        maxArea: "",
        buildingId: "",
        region: "",
        sortPrice: "",
    });
    const [page, setPage] = useState(1);
    const debounced = useDebounce(filters, 400);
    const filtersRef = useRef(filters);
    const filterErrors = validateFilters(filters);
    const { data: buildingData } = useFetch("/buildings/public");
    const buildings = buildingData?.data ?? [];
    const owner = buildings[0]?.ownerId;

    useEffect(() => {
        filtersRef.current = filters;
    }, [filters]);

    useEffect(() => {
        const currentErrors = validateFilters(filtersRef.current);
        if (currentErrors.price || currentErrors.area) return undefined;
        const request = dispatch(fetchRooms({ ...debounced, page, limit: 6 }));
        return () => request.abort();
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

                <RoomFilterBar
                    filters={filters}
                    onChange={handleFilterChange}
                    errors={filterErrors}
                    buildings={buildings}
                />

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

            <footer className="rounded-3xl bg-ink p-6 text-white dark:bg-slate-900 sm:p-8">
                <div className="grid gap-6 sm:grid-cols-2 sm:items-center">
                    <div>
                        <p className="text-xl font-bold">Quản lý nhà trọ</p>
                        <p className="mt-2 text-sm text-white/70">Thông tin liên hệ chủ trọ</p>
                    </div>
                    <div className="space-y-2 text-sm sm:text-right">
                        {owner?.name && <p className="font-semibold">{owner.name}</p>}
                        {owner?.phone && <p><a className="underline underline-offset-2" href={`tel:${owner.phone}`}>{owner.phone}</a></p>}
                        {owner?.email && <p><a className="underline underline-offset-2" href={`mailto:${owner.email}`}>{owner.email}</a></p>}
                        {!owner?.phone && !owner?.email && <p className="text-white/70">Vui lòng gửi yêu cầu qua biểu mẫu liên hệ trên trang.</p>}
                    </div>
                </div>
            </footer>
        </div>
    );
}
