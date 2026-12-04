import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchRooms } from "../features/rooms/roomSlice";
import useFetch from "../hooks/useFetch";
import RoomCard from "../components/RoomCard";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import heroImage from "../assets/hero.png";
import { imageUrl } from "../utils/imageUrl";
import {
    ArrowRightIcon,
    BuildingIcon,
    CheckIcon,
    ContactIcon,
    MapPinIcon,
    RoomIcon,
} from "../components/Icons";

const HIGHLIGHTS = [
    "Tìm phòng và hẹn xem miễn phí",
    "Giá thuê, tiền cọc, điện nước ghi rõ",
    "Phòng trống cập nhật trực tiếp từ chủ trọ",
];

const CARD_TONES = ["pink", "blue", "yellow"];

export default function GuestLandingPage() {
    const dispatch = useDispatch();
    const { items: rooms, pagination, loading, error } = useSelector((state) => state.rooms);
    const { data: buildingData } = useFetch("/buildings/public");
    const buildings = buildingData?.data ?? [];

    useEffect(() => {
        const request = dispatch(fetchRooms({ page: 1, limit: 6 }));
        return () => request.abort();
    }, [dispatch]);

    const featuredImage =
        rooms.find((r) => r.images?.[0])?.images?.[0] ||
        buildings.find((b) => b.images?.[0])?.images?.[0] ||
        "";

    return (
        <div className="space-y-14">
            {/* Hero giới thiệu */}
            <section className="relative overflow-hidden rounded-3xl border border-black/5 bg-gradient-to-br from-white via-cream to-brand-soft/75 p-6 shadow-xs sm:p-10 dark:border-white/10 dark:from-slate-900 dark:via-slate-950 dark:to-emerald-950/35">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                    <div className="space-y-6 lg:col-span-7">
                        <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/90 px-3.5 py-1 text-xs font-semibold text-brand dark:border-emerald-400/25 dark:bg-slate-900 dark:text-emerald-300">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            <span>
                                {pagination.total > 0
                                    ? `${pagination.total} phòng đang sẵn sàng đón khách`
                                    : "Hệ thống phòng trọ minh bạch"}
                            </span>
                        </span>

                        <div>
                            <h2 className="text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
                                    Chọn phòng ưng ý.
                                <span className="mt-1 block text-brand dark:text-emerald-400">
                                    Đặt lịch liền tay.
                                </span>
                            </h2>
                            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/75 dark:text-slate-300">
                                Khám phá các phòng trọ đang trống theo đúng mức giá, diện tích và khu vực bạn mong muốn. Minh bạch chi phí trước khi đi xem thực tế.
                            </p>
                        </div>

                        <ul className="grid gap-2.5 sm:grid-cols-3">
                            {HIGHLIGHTS.map((item) => (
                                <li
                                    key={item}
                                    className="flex items-start gap-2 rounded-2xl bg-white/75 px-3 py-2.5 text-xs font-medium text-ink/85 dark:bg-slate-900/75 dark:text-slate-200"
                                >
                                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <Link
                                to="/rooms"
                                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                            >
                                <span>Tìm phòng theo mong muốn</span>
                                <ArrowRightIcon className="h-4 w-4" />
                            </Link>
                            <Link
                                to="/huong-dan"
                                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/15 bg-white/80 px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white dark:border-white/15 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                            >
                                <span>Cách thuê phòng</span>
                            </Link>
                        </div>
                    </div>

                    <div className="lg:col-span-5">
                        <div className="relative mx-auto max-w-sm">
                            <div className="overflow-hidden rounded-t-[130px] rounded-b-3xl border-2 border-accent/40 bg-white p-2 shadow-md dark:border-amber-400/30 dark:bg-slate-900">
                                <img
                                    src={featuredImage ? imageUrl(featuredImage) : heroImage}
                                    alt="Không gian phòng trọ"
                                    onError={(event) => {
                                        event.currentTarget.onerror = null;
                                        event.currentTarget.src = heroImage;
                                    }}
                                    className="h-72 w-full rounded-t-[122px] rounded-b-2xl object-cover sm:h-80"
                                />
                            </div>
                            <div className="mt-3 flex items-center justify-between rounded-2xl border border-black/10 bg-white/95 px-4 py-3 text-xs shadow-xs dark:border-white/10 dark:bg-slate-900">
                                <div>
                                    <p className="font-semibold text-ink dark:text-slate-100">
                                        {buildings.length} dãy trọ đang hoạt động
                                    </p>
                                    <p className="text-ink/65 dark:text-slate-400">Hỗ trợ xem phòng & tư vấn trực tiếp</p>
                                </div>
                                <Link
                                    to="/lien-he"
                                    className="shrink-0 rounded-full bg-brand-soft px-3 py-1.5 font-semibold text-brand hover:opacity-85 dark:bg-emerald-500/20 dark:text-emerald-300"
                                >
                                    Liên hệ
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Phòng trống nổi bật */}
            <section className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-brand dark:text-emerald-400">
                            Phòng mới cập nhật
                        </p>
                        <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                            Tìm các phòng còn trống theo mong muốn của bạn
                        </h2>
                    </div>
                    <Link
                        to="/rooms"
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-cream-card dark:border-white/10 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                        <span>Xem tất cả phòng trống</span>
                        <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                </div>

                {error && (
                    <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                        {error}
                    </p>
                )}

                {loading ? (
                    <Spinner />
                ) : rooms.length === 0 ? (
                    <EmptyState
                        icon={<RoomIcon className="h-6 w-6" />}
                        title="Hiện chưa có phòng trống."
                        description="Bạn có thể để lại thông tin ở trang Liên hệ để chủ trọ báo ngay khi có phòng trống."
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
            </section>

            {/* Tìm theo dãy trọ / khu vực */}
            {buildings.length > 0 && (
                <section className="rounded-3xl bg-brand-soft/80 p-6 sm:p-10 dark:bg-emerald-950/25">
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-brand dark:text-emerald-400">
                                Tìm theo khu vực & dãy trọ
                            </p>
                            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                                Chọn dãy trọ gần nơi bạn muốn ở.
                            </h2>
                            <p className="mt-1.5 text-sm text-ink/70 dark:text-slate-300">
                                Bấm vào một dãy trọ để lọc nhanh các phòng đang còn trống tại khu vực đó.
                            </p>
                        </div>
                        <Link
                            to="/rooms"
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-xs transition-colors hover:bg-cream dark:bg-slate-900 dark:text-slate-100"
                        >
                            <span>Lọc nâng cao</span>
                            <ArrowRightIcon className="h-4 w-4" />
                        </Link>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {buildings.map((building) => (
                            <Link
                                key={building._id}
                                to={`/rooms?buildingId=${building._id}`}
                                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-black/10 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-900"
                            >
                                <div>
                                    {building.images?.[0] ? (
                                        <img
                                            src={imageUrl(building.images[0])}
                                            alt={building.name}
                                            className="mb-4 h-40 w-full rounded-2xl object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="mb-4 flex h-40 w-full items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-900 to-emerald-700 text-white/90">
                                            <BuildingIcon className="h-12 w-12 opacity-80" />
                                        </div>
                                    )}
                                    <h3 className="text-lg font-bold text-ink dark:text-slate-100">
                                        {building.name}
                                    </h3>
                                    <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-ink/70 dark:text-slate-400">
                                        <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand dark:text-emerald-400" />
                                        <span>{building.address}</span>
                                    </p>
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3 text-sm font-semibold text-brand dark:border-white/10 dark:text-emerald-400">
                                    <span>Xem phòng trống</span>
                                    <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Khối điều hướng cuối trang chủ */}
            <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-6">
                    <div className="flex items-start gap-4">
                        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                            <ContactIcon className="h-6 w-6" />
                        </span>
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">
                                Chưa chọn được phòng phù hợp?
                            </h2>
                            <p className="mt-1 text-sm text-ink/70 dark:text-slate-300">
                                Xem hướng dẫn thuê phòng 5 bước hoặc gửi thông tin kèm khung giờ tiện nghe máy / Zalo để chủ trọ tư vấn giúp bạn.
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/huong-dan"
                            className="inline-flex min-h-10 items-center rounded-full border border-black/15 px-5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-cream-card dark:border-white/15 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                            Xem cách thuê phòng
                        </Link>
                        <Link
                            to="/lien-he"
                            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                        >
                            <span>Đi tới trang Liên hệ</span>
                            <ArrowRightIcon className="h-4 w-4" />
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
