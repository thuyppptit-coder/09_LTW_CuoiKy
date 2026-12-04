import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchRooms } from "../features/rooms/roomSlice";
import { useDebounce } from "../hooks/useDebounce";
import useFetch from "../hooks/useFetch";
import RoomCard from "../components/RoomCard";
import RoomFilterBar from "../components/RoomFilterBar";
import Pagination from "../components/Pagination";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import Button from "../components/Button";
import { ArrowRightIcon, ContactIcon, RoomIcon } from "../components/Icons";

const CARD_TONES = ["pink", "blue", "yellow"];
const EMPTY_FILTERS = {
    minPrice: "",
    maxPrice: "",
    minArea: "",
    maxArea: "",
    buildingId: "",
    region: "",
    sortPrice: "",
};

const validateFilters = ({ minPrice, maxPrice, minArea, maxArea }) => ({
    price: minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice)
        ? "Giá từ không được lớn hơn giá đến"
        : "",
    area: minArea !== "" && maxArea !== "" && Number(minArea) > Number(maxArea)
        ? "Diện tích từ không được lớn hơn diện tích đến"
        : "",
});

function GuestRoomsContent({ initialBuildingId, initialRegion, onClearSearchParams }) {
    const dispatch = useDispatch();
    const { items: rooms, pagination, loading, error } = useSelector((state) => state.rooms);
    const [filters, setFilters] = useState({
        ...EMPTY_FILTERS,
        buildingId: initialBuildingId,
        region: initialRegion,
    });
    const [page, setPage] = useState(1);
    const debounced = useDebounce(filters, 400);
    const filtersRef = useRef(filters);
    const filterErrors = validateFilters(filters);
    const { data: buildingData } = useFetch("/buildings/public");
    const buildings = buildingData?.data ?? [];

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

    const hasActiveFilters = Object.values(filters).some((value) => value !== "");

    const handleResetFilters = () => {
        setFilters(EMPTY_FILTERS);
        setPage(1);
        onClearSearchParams();
    };

    return (
        <div className="space-y-8">
            <section>
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-brand dark:text-emerald-400">
                            Tìm phòng trống
                        </p>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                            Phòng trọ đang trống
                        </h1>
                        <p className="mt-1.5 text-sm text-ink/70 dark:text-slate-300">
                            Lọc phòng theo mức giá, diện tích, dãy trọ và khu vực phù hợp nhu cầu của bạn.
                        </p>
                    </div>
                    {hasActiveFilters && (
                        <Button variant="secondary" onClick={handleResetFilters}>
                            Xóa bộ lọc
                        </Button>
                    )}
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
                        description="Hãy thử nới lỏng khoảng giá, diện tích hoặc xóa bộ lọc để xem thêm lựa chọn."
                    />
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

            <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs sm:p-7 dark:border-white/10 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                            <ContactIcon className="h-5 w-5" />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold">Cần tư vấn hoặc đặt lịch xem phòng?</h2>
                            <p className="mt-0.5 text-sm text-ink/70 dark:text-slate-300">
                                Chuyển sang trang Liên hệ để gọi điện, nhắn Zalo hoặc để lại khung giờ tiện nghe máy cho chủ trọ.
                            </p>
                        </div>
                    </div>
                    <Link
                        to="/lien-he"
                        className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                    >
                        <span>Liên hệ ngay</span>
                        <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                </div>
            </section>
        </div>
    );
}

export default function GuestRoomsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialBuildingId = searchParams.get("buildingId") || "";
    const initialRegion = searchParams.get("region") || "";

    return (
        <GuestRoomsContent
            key={`${initialBuildingId}:${initialRegion}`}
            initialBuildingId={initialBuildingId}
            initialRegion={initialRegion}
            onClearSearchParams={() => {
                if (initialBuildingId || initialRegion) setSearchParams({});
            }}
        />
    );
}
