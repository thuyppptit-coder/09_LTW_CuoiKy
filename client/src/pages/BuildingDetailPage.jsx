import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    ArrowLeft,
    CalendarCheck,
    Car,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Droplets,
    Images,
    MapPin,
    ShieldCheck,
    Sparkles,
    Users,
    Wifi,
    X,
    Zap,
} from "lucide-react";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";
import ContactForm from "../components/ContactForm";
import RoomDetailView from "../components/RoomDetailView";
import heroImage from "../assets/hero.jpg";
import { formatMoney } from "../utils/format";
import { imageUrl } from "../utils/imageUrl";
import {
    getBuildingAmenities,
    getRoomMeta,
    ROOM_STATUS_BADGE,
} from "../utils/buildingMeta";

const AMENITY_ICONS = {
    hours: Clock,
    wifi: Wifi,
    elevator: Sparkles,
    lock: ShieldCheck,
    camera: ShieldCheck,
    parking: Car,
    laundry: CheckCircle2,
};

export default function BuildingDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const { data, loading, error } = useFetch(`/buildings/public/${id}`);

    const [lightboxIdx, setLightboxIdx] = useState(-1);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [showVisitModal, setShowVisitModal] = useState(false);
    // Phòng khách chọn khi hẹn xem; rỗng = chưa chọn phòng, hẹn xem chung cả dãy
    const [visitRoomId, setVisitRoomId] = useState("");

    const closeVisitModal = () => {
        setShowVisitModal(false);
        setVisitRoomId("");
    };

    if (loading) return <Spinner />;
    if (error || !data?.data) {
        return (
            <div className="rounded-2xl bg-white p-6 shadow-xs dark:bg-slate-900">
                <p className="mb-4 text-sm text-rose-700 dark:text-rose-300">
                    {error || "Không tìm thấy dãy trọ."}
                </p>
                <Link
                    to="/"
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                >
                    <ArrowLeft className="h-4 w-4" /> Về trang chủ
                </Link>
            </div>
        );
    }

    const building = data.data;
    const rooms = building.rooms || [];
    const availableRooms = rooms.filter((room) => room.status === "available");
    const amenities = getBuildingAmenities(building);

    // Gộp ảnh không gian chung + ảnh đại diện phòng tạo Bento Grid Gallery chuẩn Booking (không trùng URL)
    const allImages = [
        ...(building.images || []).map((url, i) => ({
            url,
            caption: i === 0 ? `Mặt tiền ${building.name}` : `Không gian chung ${building.name}`,
        })),
        ...rooms.flatMap((r) =>
            (r.images || []).map((url) => ({ url, caption: `Phòng ${r.name} · ${r.area}m²` }))
        ),
    ].filter((img, idx, arr) => img.url && arr.findIndex((x) => x.url === img.url) === idx);

    const gallery = allImages.length > 0 ? allImages : [{ url: heroImage, caption: building.name }];
    const bentoSlots = gallery.slice(0, 5);
    const extraCount = Math.max(0, gallery.length - bentoSlots.length);

    return (
        <div className="space-y-8">
            {/* Header Info */}
            <section className="space-y-4">
                <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-emerald-400"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Quay lại danh sách dãy trọ</span>
                </Link>

                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                        <h1 className="text-3xl font-extrabold tracking-tight text-ink dark:text-white">
                            {building.name}
                        </h1>
                        <p className="flex items-center gap-1.5 text-sm text-ink/75 dark:text-slate-300">
                            <MapPin className="h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                            <span>{building.address}</span>
                        </p>
                    </div>

                    {user?.role !== "owner" && (
                        <button
                            type="button"
                            onClick={() => setShowVisitModal(true)}
                            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                        >
                            <CalendarCheck className="h-4 w-4" />
                            <span>Hẹn xem trực tiếp</span>
                        </button>
                    )}
                </div>
            </section>

            {/* Bento Grid Gallery bất đối xứng đặc trưng Booking.com */}
            <section className="grid gap-2 overflow-hidden rounded-2xl md:h-[380px] md:grid-cols-4 md:grid-rows-2">
                {bentoSlots.map((item, idx) => {
                    const isHero = idx === 0;
                    const isLast = idx === bentoSlots.length - 1;
                    return (
                        <button
                            key={`${item.url}-${idx}`}
                            type="button"
                            onClick={() => setLightboxIdx(idx)}
                            className={`group relative cursor-pointer overflow-hidden bg-slate-200 text-left dark:bg-slate-800 ${
                                isHero ? "h-60 md:col-span-2 md:row-span-2 md:h-full" : "h-40 md:h-full"
                            }`}
                        >
                            <img
                                src={item.url === heroImage ? heroImage : imageUrl(item.url, isHero ? 900 : 500)}
                                alt={item.caption}
                                loading={isHero ? "eager" : "lazy"}
                                decoding="async"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            {isLast && gallery.length > 1 && (
                                <span className="absolute inset-0 flex items-center justify-center gap-2 bg-black/45 text-sm font-bold text-white backdrop-blur-[1px] transition-colors group-hover:bg-black/55">
                                    <Images className="h-4 w-4" />
                                    <span>
                                        {extraCount > 0 ? `+${extraCount} Xem tất cả ảnh` : `Xem tất cả (${gallery.length} ảnh)`}
                                    </span>
                                </span>
                            )}
                        </button>
                    );
                })}
            </section>

            {/* Tiện ích chung & Chi phí cơ bản của dãy trọ */}
            <section className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-2xl border border-black/10 bg-white p-6 lg:col-span-8 dark:border-white/10 dark:bg-slate-900">
                    <h2 className="text-lg font-bold text-ink dark:text-white">
                        Không gian chung & Tiện ích dãy trọ
                    </h2>
                    <p className="text-sm leading-relaxed text-ink/80 dark:text-slate-300">
                        {building.description || "Dãy trọ sạch sẽ, an ninh tốt, thuận tiện đi học và đi làm."}
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1">
                        {amenities.map((item) => {
                            const Icon = AMENITY_ICONS[item.key] || CheckCircle2;
                            return (
                                <span
                                    key={item.key}
                                    className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-cream-card/70 px-3.5 py-2 text-xs font-semibold text-ink dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    <Icon className="h-4 w-4 text-brand dark:text-emerald-400" />
                                    <span>{item.label}</span>
                                </span>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-black/10 bg-brand-soft/75 p-6 lg:col-span-4 dark:border-white/10 dark:bg-emerald-950/30">
                    <h2 className="text-base font-bold text-brand dark:text-emerald-300">
                        Đơn giá dịch vụ chung
                    </h2>
                    <dl className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <dt className="inline-flex items-center gap-1.5 text-ink/75 dark:text-slate-300">
                                <Zap className="h-4 w-4 text-amber-500" /> Giá điện
                            </dt>
                            <dd className="font-bold tabular-nums">{formatMoney(building.electricPrice)}/kWh</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="inline-flex items-center gap-1.5 text-ink/75 dark:text-slate-300">
                                <Droplets className="h-4 w-4 text-sky-500" /> Giá nước
                            </dt>
                            <dd className="font-bold tabular-nums">{formatMoney(building.waterPrice)}/m³</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="inline-flex items-center gap-1.5 text-ink/75 dark:text-slate-300">
                                <Wifi className="h-4 w-4 text-emerald-600" /> Phí dịch vụ
                            </dt>
                            <dd className="font-bold tabular-nums">{formatMoney(building.serviceFee)}/tháng</dd>
                        </div>
                    </dl>
                </div>
            </section>

            {/* Danh sách toàn bộ phòng trong dãy */}
            <section className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-2xl font-bold tracking-tight text-ink dark:text-white">
                        Danh sách phòng tại {building.name} ({rooms.length} phòng)
                    </h2>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        {building.availableRooms} phòng đang trống
                    </p>
                </div>

                <div className="space-y-3">
                    {rooms.map((room) => {
                        const meta = getRoomMeta(room);
                        const statusInfo = ROOM_STATUS_BADGE[room.status] || ROOM_STATUS_BADGE.available;
                        const thumb = room.images?.[0] ? imageUrl(room.images[0], 450) : heroImage;

                        return (
                            <article
                                key={room._id}
                                className="grid items-center gap-4 rounded-2xl border border-black/10 bg-white p-4 shadow-xs transition-shadow hover:shadow-md md:grid-cols-12 dark:border-white/10 dark:bg-slate-900"
                            >
                                <div className="overflow-hidden rounded-xl md:col-span-3">
                                    <img
                                        src={thumb}
                                        alt={`Phòng ${room.name}`}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-36 w-full object-cover md:h-28"
                                    />
                                </div>

                                <div className="space-y-2 md:col-span-6">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-lg font-bold text-ink dark:text-slate-100">
                                            Phòng {room.name} · {meta.floor}
                                        </h3>
                                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusInfo.cls}`}>
                                            {statusInfo.label}
                                        </span>
                                    </div>

                                    {room.description && (
                                        <p className="text-xs leading-relaxed text-ink/75 dark:text-slate-300">
                                            {room.description}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="rounded-lg bg-cream-card px-2.5 py-1 font-semibold tabular-nums dark:bg-slate-800">
                                            {room.area} m²
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-lg bg-cream-card px-2.5 py-1 font-medium dark:bg-slate-800">
                                            <Users className="h-3.5 w-3.5 text-brand dark:text-emerald-400" /> Tối đa {meta.maxPeople} người
                                        </span>
                                        {meta.features.slice(0, 3).map((tag) => (
                                            <span
                                                key={tag}
                                                className="rounded-lg bg-brand-soft px-2.5 py-1 font-medium text-brand dark:bg-emerald-500/15 dark:text-emerald-300"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-row items-center justify-between gap-3 border-t border-black/5 pt-3 md:col-span-3 md:flex-col md:items-end md:border-t-0 md:pt-0 dark:border-white/10">
                                    <div className="md:text-right">
                                        <p className="text-xl font-extrabold text-brand tabular-nums dark:text-emerald-400">
                                            {formatMoney(room.price)}
                                            <span className="text-xs font-normal text-ink/60 dark:text-slate-400">/tháng</span>
                                        </p>
                                        <p className="text-[11px] text-ink/65 dark:text-slate-400">
                                            Điện {formatMoney(building.electricPrice)} · Nước {formatMoney(building.waterPrice)}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedRoom(room)}
                                        className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                                    >
                                        Xem chi tiết phòng
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>

            {/* Modal Chi tiết phòng 2 cột (Split View — Màn hình 3) */}
            {selectedRoom && (
                <div
                    className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs sm:p-6"
                    onClick={() => setSelectedRoom(null)}
                >
                    <div
                        className="my-auto w-full max-w-6xl rounded-3xl bg-cream p-4 shadow-2xl sm:p-6 dark:bg-slate-950"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <RoomDetailView
                            room={selectedRoom}
                            building={building}
                            showActions={user?.role !== "owner"}
                            onClose={() => setSelectedRoom(null)}
                        />
                    </div>
                </div>
            )}

            {/* Modal Đặt lịch xem dãy trọ */}
            {showVisitModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
                    onClick={closeVisitModal}
                >
                    <div
                        className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div>
                                <h3 className="text-lg font-bold text-brand dark:text-emerald-300">
                                    Đặt lịch xem {building.name}
                                </h3>
                                <p className="text-xs text-ink/65 dark:text-slate-400">{building.address}</p>
                            </div>
                            <button
                                type="button"
                                onClick={closeVisitModal}
                                aria-label="Đóng"
                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        {/* Phòng là tuỳ chọn: không chọn thì liên hệ không gắn phòng nào (hẹn xem chung cả dãy) */}
                        <div className="mb-4">
                            <label
                                htmlFor="visit-room"
                                className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200"
                            >
                                Phòng muốn xem (không bắt buộc)
                            </label>
                            <select
                                id="visit-room"
                                value={visitRoomId}
                                onChange={(e) => setVisitRoomId(e.target.value)}
                                className="min-h-10 w-full rounded-xl border border-black/10 bg-white/80 px-3.5 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100"
                            >
                                <option value="">Chưa chọn — xem chung cả dãy</option>
                                {availableRooms.map((room) => (
                                    <option key={room._id} value={room._id}>
                                        Phòng {room.name} · {formatMoney(room.price)}/tháng
                                    </option>
                                ))}
                            </select>
                        </div>
                        <ContactForm
                            roomId={visitRoomId || null}
                            defaultMessage={`Chào anh/chị, mình muốn hẹn lịch đến xem trực tiếp các phòng đang trống tại ${building.name} (${building.address}).`}
                        />
                    </div>
                </div>
            )}

            {/* Lightbox xem toàn bộ ảnh dãy trọ */}
            {lightboxIdx >= 0 && (
                <div
                    className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"
                    onClick={() => setLightboxIdx(-1)}
                >
                    <button
                        type="button"
                        onClick={() => setLightboxIdx(-1)}
                        className="absolute top-4 right-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    <div className="relative max-w-4xl" onClick={(e) => e.stopPropagation()}>
                        <img
                            src={
                                gallery[lightboxIdx].url === heroImage
                                    ? heroImage
                                    : imageUrl(gallery[lightboxIdx].url, 900)
                            }
                            alt={gallery[lightboxIdx].caption}
                            className="max-h-[75vh] w-full rounded-2xl object-contain"
                        />
                        <button
                            type="button"
                            onClick={() => setLightboxIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                            className="absolute top-1/2 left-2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setLightboxIdx((i) => (i + 1) % gallery.length)}
                            className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                        <p className="mt-3 text-center text-sm text-white/90">
                            {gallery[lightboxIdx].caption} ({lightboxIdx + 1}/{gallery.length})
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
