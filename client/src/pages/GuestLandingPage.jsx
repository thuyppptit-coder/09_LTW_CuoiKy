import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    Building2,
    CheckCircle2,
    MapPin,
    Search,
    SlidersHorizontal,
} from "lucide-react";
import useFetch from "../hooks/useFetch";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import heroImage from "../assets/hero.jpg";
import { formatMoney } from "../utils/format";
import { imageUrl } from "../utils/imageUrl";
import {
    BUILDING_CATEGORIES,
    getBuildingCategory,
    getCategoryLabel,
} from "../utils/buildingMeta";

const EMPTY_LIST = [];

const HIGHLIGHTS = [
    "Cho thuê chính chủ, không môi giới",
    "Minh bạch giá thuê, cọc, điện nước",
    "Xem phòng & ký hợp đồng trực tiếp",
];

const PRICE_RANGES = [
    { id: "all", label: "Mọi mức giá" },
    { id: "under3", label: "Dưới 3 triệu" },
    { id: "3to4", label: "3 – 4 triệu" },
    { id: "over4", label: "Trên 4 triệu" },
];

const matchesPrice = (building, priceRange) => {
    if (priceRange === "all") return true;
    const min = building.minPrice ?? 0;
    const max = building.maxPrice ?? min;
    if (priceRange === "under3") return min > 0 && min < 3000000;
    if (priceRange === "3to4") return max >= 3000000 && min <= 4000000;
    if (priceRange === "over4") return max >= 4000000;
    return true;
};

export default function GuestLandingPage() {
    const { data, loading, error } = useFetch("/buildings/public");
    const buildings = data?.data ?? EMPTY_LIST;

    const [keyword, setKeyword] = useState("");
    const [priceRange, setPriceRange] = useState("all");
    const [category, setCategory] = useState("all");

    const totalAvailable = useMemo(
        () => buildings.reduce((sum, b) => sum + (b.availableRooms || 0), 0),
        [buildings]
    );

    const featuredImage =
        buildings.find((b) => b.previewImages?.[0])?.previewImages?.[0] ||
        buildings.find((b) => b.images?.[0])?.images?.[0] ||
        "";

    const filtered = useMemo(() => {
        const q = keyword.trim().toLowerCase();
        return buildings.filter((b) => {
            if (category !== "all" && getBuildingCategory(b) !== category) return false;
            if (!matchesPrice(b, priceRange)) return false;
            if (!q) return true;
            return `${b.name} ${b.address} ${b.description || ""}`.toLowerCase().includes(q);
        });
    }, [buildings, category, priceRange, keyword]);

    const hasFilters = keyword.trim() !== "" || priceRange !== "all" || category !== "all";

    return (
        <div className="space-y-12">
            {/* Hero giới thiệu giữ nguyên phong cách xanh lá - kem be */}
            <section className="relative overflow-hidden rounded-3xl border border-black/5 bg-gradient-to-br from-white via-cream to-brand-soft/75 p-6 shadow-xs sm:p-10 dark:border-white/10 dark:from-slate-900 dark:via-slate-950 dark:to-emerald-950/35">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                    <div className="space-y-6 lg:col-span-7">
                        <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white/90 px-3.5 py-1 text-xs font-semibold text-brand dark:border-emerald-400/25 dark:bg-slate-900 dark:text-emerald-300">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            <span>
                                {totalAvailable > 0
                                    ? `${buildings.length} dãy trọ chính chủ · ${totalAvailable} phòng đang sẵn sàng`
                                    : "Hệ thống phòng trọ chính chủ minh bạch"}
                            </span>
                        </span>

                        <div>
                            <h1 className="text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
                                Chọn phòng ưng ý.
                                <span className="mt-1 block text-brand dark:text-emerald-400">
                                    Đặt lịch liền tay.
                                </span>
                            </h1>
                            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/75 dark:text-slate-300">
                                Toàn bộ các dãy trọ quanh Hà Nội đều do chúng tôi trực tiếp vận hành và quản lý. Dễ dàng chọn phòng theo mức giá, diện tích, xem rõ chi phí và hẹn xem trực tiếp không qua môi giới.
                            </p>
                        </div>

                        <ul className="grid gap-2.5 sm:grid-cols-3">
                            {HIGHLIGHTS.map((item) => (
                                <li
                                    key={item}
                                    className="flex items-start gap-2 rounded-2xl bg-white/75 px-3 py-2.5 text-xs font-medium text-ink/85 dark:bg-slate-900/75 dark:text-slate-200"
                                >
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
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
                                <ArrowRight className="h-4 w-4" />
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
                                    src={featuredImage ? imageUrl(featuredImage, 700) : heroImage}
                                    alt="Không gian phòng trọ"
                                    decoding="async"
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
                                        {buildings.length} dãy trọ chính chủ đang hoạt động
                                    </p>
                                    <p className="text-ink/65 dark:text-slate-400">Xem phòng & ký hợp đồng trực tiếp</p>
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

            {/* Thanh tìm kiếm & lọc dãy trọ đồng bộ tone xanh lá - kem be */}
            <section className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-brand dark:text-emerald-400">
                            Khám phá theo khu vực Hà Nội
                        </p>
                        <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            {filtered.length} dãy trọ phù hợp quanh Hà Nội
                        </h2>
                    </div>
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={() => {
                                setKeyword("");
                                setPriceRange("all");
                                setCategory("all");
                            }}
                            className="cursor-pointer text-sm font-semibold text-brand hover:underline dark:text-emerald-400"
                        >
                            Đặt lại bộ lọc
                        </button>
                    )}
                </div>

                {/* Bộ lọc gọn trên nền kem be */}
                <div className="space-y-3 rounded-3xl border border-black/10 bg-cream-card/75 p-3.5 shadow-xs dark:border-white/10 dark:bg-slate-900/70">
                    <div className="grid gap-2.5 md:grid-cols-12">
                        <label className="flex items-center gap-2.5 rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-ink md:col-span-6 dark:border-white/10 dark:bg-slate-950 dark:text-slate-100">
                            <Search className="h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                            <input
                                type="text"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                placeholder="Tìm theo quận, đường, gần trường (VD: Cầu Giấy, Hà Đông, Bách Khoa...)"
                                className="w-full bg-transparent text-sm outline-none placeholder:text-ink/45 dark:placeholder:text-slate-500"
                            />
                        </label>

                        <select
                            value={priceRange}
                            onChange={(e) => setPriceRange(e.target.value)}
                            aria-label="Khoảng giá"
                            className="min-h-11 rounded-2xl border border-black/10 bg-white px-3.5 text-sm font-medium text-ink outline-none md:col-span-3 dark:border-white/10 dark:bg-slate-950 dark:text-slate-100"
                        >
                            {PRICE_RANGES.map((item) => (
                                <option key={item.id} value={item.id}>{item.label}</option>
                            ))}
                        </select>

                        <Link
                            to="/rooms"
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-hover md:col-span-3 dark:bg-emerald-500 dark:text-ink"
                        >
                            <SlidersHorizontal className="h-4 w-4" />
                            <span>Lọc phòng nâng cao</span>
                        </Link>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {BUILDING_CATEGORIES.map((tab) => {
                            const active = category === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setCategory(tab.id)}
                                    className={`inline-flex min-h-9 cursor-pointer items-center rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                                        active
                                            ? "bg-brand text-white shadow-xs dark:bg-emerald-500 dark:text-ink"
                                            : "border border-black/10 bg-white/90 text-ink/80 hover:border-brand/40 hover:text-brand dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-300"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {error && (
                    <p className="rounded-2xl bg-rose-100 px-4 py-3 text-sm text-rose-900 dark:bg-rose-500/20 dark:text-rose-200">
                        {error}
                    </p>
                )}

                {loading ? (
                    <Spinner />
                ) : filtered.length === 0 ? (
                    <EmptyState
                        icon={<Building2 className="h-6 w-6" />}
                        title="Không tìm thấy dãy trọ phù hợp."
                        description="Thử đổi từ khóa khu vực, nới lỏng mức giá hoặc chọn 'Tất cả dãy trọ'."
                    />
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {filtered.map((building) => {
                            const catLabel = getCategoryLabel(getBuildingCategory(building));
                            const cover = building.images?.[0] ? imageUrl(building.images[0], 600) : heroImage;

                            return (
                                <article
                                    key={building._id}
                                    className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-black/10 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-900"
                                >
                                    <div>
                                        <Link to={`/buildings/${building._id}`} className="relative block h-48 overflow-hidden bg-cream-card dark:bg-slate-800">
                                            <img
                                                src={cover}
                                                alt={building.name}
                                                loading="lazy"
                                                decoding="async"
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = heroImage;
                                                }}
                                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                            <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-brand shadow-xs dark:bg-slate-900/90 dark:text-emerald-300">
                                                {catLabel}
                                            </span>
                                        </Link>

                                        <div className="space-y-2.5 p-5">
                                            <div className="flex items-start justify-between gap-2">
                                                <Link
                                                    to={`/buildings/${building._id}`}
                                                    className="text-lg font-bold text-ink transition-colors hover:text-brand dark:text-slate-100 dark:hover:text-emerald-400"
                                                >
                                                    {building.name}
                                                </Link>
                                                <span
                                                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                        building.availableRooms > 0
                                                            ? "bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300"
                                                            : "bg-cream-card text-ink/60 dark:bg-slate-800 dark:text-slate-400"
                                                    }`}
                                                >
                                                    {building.availableRooms > 0
                                                        ? `Còn ${building.availableRooms} phòng trống`
                                                        : "Tạm hết phòng"}
                                                </span>
                                            </div>

                                            <p className="flex items-start gap-1.5 text-xs text-ink/70 dark:text-slate-400">
                                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand dark:text-emerald-400" />
                                                <span>{building.address}</span>
                                            </p>

                                            {building.description && (
                                                <p className="line-clamp-2 text-xs leading-relaxed text-ink/75 dark:text-slate-300">
                                                    {building.description}
                                                </p>
                                            )}

                                            <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-brand dark:text-emerald-400">
                                                <span className="inline-flex items-center gap-1 font-medium">
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Miễn phí xem phòng
                                                </span>
                                                <span className="inline-flex items-center gap-1 font-medium">
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Điện {formatMoney(building.electricPrice)}/kWh
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-end justify-between gap-3 border-t border-black/5 px-5 py-4 dark:border-white/10">
                                        <div>
                                            <p className="text-[11px] text-ink/60 dark:text-slate-400">Giá tham khảo từ</p>
                                            <p className="text-lg font-extrabold text-brand tabular-nums dark:text-emerald-400">
                                                {building.minPrice ? formatMoney(building.minPrice) : "Liên hệ"}
                                                {building.minPrice && (
                                                    <span className="text-xs font-normal text-ink/60 dark:text-slate-400">/tháng</span>
                                                )}
                                            </p>
                                        </div>

                                        <Link
                                            to={`/buildings/${building._id}`}
                                            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                                        >
                                            <span>Xem danh sách phòng</span>
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
