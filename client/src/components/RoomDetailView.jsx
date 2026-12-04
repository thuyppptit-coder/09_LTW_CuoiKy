import { useState } from "react";
import { Link } from "react-router-dom";
import {
    CalendarCheck,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Droplets,
    Home,
    Layers,
    MapPin,
    Maximize2,
    ShieldCheck,
    Users,
    Wifi,
    X,
    Zap,
} from "lucide-react";
import ContactForm from "./ContactForm";
import heroImage from "../assets/hero.jpg";
import { formatMoney } from "../utils/format";
import { imageUrl } from "../utils/imageUrl";
import { getRoomMeta, ROOM_STATUS_BADGE } from "../utils/buildingMeta";

export default function RoomDetailView({ room, building, showActions = true, onClose = null }) {
    const resolvedBuilding = building || room.buildingId || {};
    const gallery = [
        ...(room.images || []).map((url, i) => ({
            url,
            caption: i === 0 ? `Không gian chính phòng ${room.name}` : `Góc tiện ích phòng ${room.name}`,
        })),
        ...(resolvedBuilding.images || []).map((url, i) => ({
            url,
            caption: i === 0 ? `Khuôn viên ${resolvedBuilding.name || "dãy trọ"}` : `Tiện ích chung dãy trọ`,
        })),
    ].filter((item) => Boolean(item.url));

    const slides = gallery.length > 0 ? gallery : [{ url: heroImage, caption: `Phòng ${room.name}` }];

    const [activeIdx, setActiveIdx] = useState(0);
    const [contactIntent, setContactIntent] = useState(""); // "" | "deposit" | "visit"

    const current = slides[activeIdx] || slides[0];
    const meta = getRoomMeta(room);
    const badge = ROOM_STATUS_BADGE[room.status] || ROOM_STATUS_BADGE.available;
    const isAvailable = room.status === "available";

    const prevSlide = () => setActiveIdx((i) => (i - 1 + slides.length) % slides.length);
    const nextSlide = () => setActiveIdx((i) => (i + 1) % slides.length);

    const defaultMessage =
        contactIntent === "deposit"
            ? `Chào anh/chị, mình muốn đặt cọc giữ phòng ${room.name} (${resolvedBuilding.name || ""}). Nhờ bên mình xác nhận lịch và thủ tục giúp mình nhé.`
            : `Chào anh/chị, mình muốn đăng ký xem trực tiếp phòng ${room.name} (${resolvedBuilding.name || ""}).`;

    return (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Cột trái (~58%): Trình chiếu ảnh chi tiết + Mô tả */}
            <div className="space-y-4 lg:col-span-7">
                <div className="relative overflow-hidden rounded-2xl border border-black/10 bg-slate-900 dark:border-white/10">
                    <img
                        src={current.url === heroImage ? heroImage : imageUrl(current.url, 900)}
                        alt={current.caption}
                        decoding="async"
                        onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = heroImage;
                        }}
                        className="h-72 w-full object-cover sm:h-[420px]"
                    />

                    {slides.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={prevSlide}
                                aria-label="Ảnh trước"
                                className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs transition-colors hover:bg-black/75"
                            >
                                <ChevronLeft className="h-5 w-5" />
                            </button>
                            <button
                                type="button"
                                onClick={nextSlide}
                                aria-label="Ảnh sau"
                                className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs transition-colors hover:bg-black/75"
                            >
                                <ChevronRight className="h-5 w-5" />
                            </button>
                        </>
                    )}

                    <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2">
                        <span className="truncate rounded-lg bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs">
                            {current.caption}
                        </span>
                        <span className="shrink-0 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold text-white tabular-nums backdrop-blur-xs">
                            {activeIdx + 1} / {slides.length}
                        </span>
                    </div>
                </div>

                {/* Dải thumbnail click chuyển ảnh */}
                {slides.length > 1 && (
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                        {slides.map((slide, idx) => (
                            <button
                                key={`${slide.url}-${idx}`}
                                type="button"
                                onClick={() => setActiveIdx(idx)}
                                className={`cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                                    idx === activeIdx
                                        ? "border-brand ring-2 ring-brand/25 dark:border-emerald-400 dark:ring-emerald-400/25"
                                        : "border-transparent opacity-70 hover:opacity-100"
                                }`}
                            >
                                <img
                                    src={slide.url === heroImage ? heroImage : imageUrl(slide.url, 300)}
                                    alt={slide.caption}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-16 w-full object-cover sm:h-20"
                                />
                            </button>
                        ))}
                    </div>
                )}

                {/* Mô tả phòng & địa chỉ dãy trọ */}
                <div className="space-y-3 rounded-2xl border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-slate-900">
                    <h2 className="text-base font-bold text-ink dark:text-white">Giới thiệu phòng {room.name}</h2>
                    <p className="text-sm leading-relaxed text-ink/80 dark:text-slate-300">
                        {room.description || "Phòng khép kín sạch sẽ, thoáng mát, sẵn sàng dọn vào ở ngay."}
                    </p>
                    {resolvedBuilding.address && (
                        <p className="flex items-start gap-2 border-t border-black/5 pt-3 text-xs text-ink/70 dark:border-white/10 dark:text-slate-400">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                            <span>
                                <strong className="text-ink dark:text-slate-200">{resolvedBuilding.name}</strong> — {resolvedBuilding.address}
                            </span>
                        </p>
                    )}
                </div>
            </div>

            {/* Cột phải (~42%, Sticky): Giá, Bảng kê phí, Thông số, Nội thất & CTA */}
            <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-5">
                <div className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-slate-900">
                    {/* Tiêu đề + Trạng thái + Giá nổi bật */}
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-2xl font-extrabold tracking-tight text-ink dark:text-white">
                                    Phòng {room.name}
                                </h1>
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}>
                                    {badge.label}
                                </span>
                            </div>
                            {resolvedBuilding._id && (
                                <Link
                                    to={`/buildings/${resolvedBuilding._id}`}
                                    onClick={() => onClose?.()}
                                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline dark:text-emerald-400"
                                >
                                    <Home className="h-3.5 w-3.5" />
                                    <span>{resolvedBuilding.name}</span>
                                </Link>
                            )}
                        </div>
                        {onClose && (
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Đóng"
                                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>

                    <div className="rounded-2xl bg-brand-soft/80 p-4 dark:bg-emerald-950/40">
                        <p className="text-xs font-medium text-brand dark:text-emerald-300">Giá thuê hàng tháng</p>
                        <p className="mt-0.5 text-3xl font-extrabold tracking-tight text-brand tabular-nums dark:text-emerald-400">
                            {formatMoney(room.price)}
                            <span className="text-sm font-normal opacity-75">/tháng</span>
                        </p>
                        <p className="mt-1 text-xs text-ink/75 tabular-nums dark:text-slate-300">
                            Tiền cọc giữ phòng: <strong>{formatMoney(room.deposit ?? room.price)}</strong>
                        </p>
                    </div>

                    {/* Thông số phòng */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-cream-card/80 p-2.5 dark:bg-slate-800/70">
                            <Maximize2 className="mx-auto h-4 w-4 text-brand dark:text-emerald-400" />
                            <p className="mt-1 text-xs font-bold tabular-nums">{room.area} m²</p>
                            <p className="text-[11px] opacity-60">Diện tích</p>
                        </div>
                        <div className="rounded-xl bg-cream-card/80 p-2.5 dark:bg-slate-800/70">
                            <Layers className="mx-auto h-4 w-4 text-brand dark:text-emerald-400" />
                            <p className="mt-1 text-xs font-bold">{meta.floor}</p>
                            <p className="text-[11px] opacity-60">Vị trí tầng</p>
                        </div>
                        <div className="rounded-xl bg-cream-card/80 p-2.5 dark:bg-slate-800/70">
                            <Users className="mx-auto h-4 w-4 text-brand dark:text-emerald-400" />
                            <p className="mt-1 text-xs font-bold">Tối đa {meta.maxPeople}</p>
                            <p className="text-[11px] opacity-60">Người ở</p>
                        </div>
                    </div>

                    {/* Bảng kê chi phí dịch vụ */}
                    <div className="space-y-2 border-t border-black/5 pt-4 text-sm dark:border-white/10">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-ink/60 dark:text-slate-400">
                            Chi phí dịch vụ minh bạch
                        </h3>
                        <div className="flex items-center justify-between py-1">
                            <span className="inline-flex items-center gap-2 text-ink/75 dark:text-slate-300">
                                <Zap className="h-4 w-4 text-amber-500" /> Tiền điện
                            </span>
                            <strong className="tabular-nums">{formatMoney(resolvedBuilding.electricPrice ?? 3500)}/kWh</strong>
                        </div>
                        <div className="flex items-center justify-between py-1">
                            <span className="inline-flex items-center gap-2 text-ink/75 dark:text-slate-300">
                                <Droplets className="h-4 w-4 text-sky-500" /> Tiền nước
                            </span>
                            <strong className="tabular-nums">{formatMoney(resolvedBuilding.waterPrice ?? 15000)}/m³</strong>
                        </div>
                        <div className="flex items-center justify-between py-1">
                            <span className="inline-flex items-center gap-2 text-ink/75 dark:text-slate-300">
                                <Wifi className="h-4 w-4 text-emerald-600" /> Dịch vụ (Wifi, rác, vệ sinh)
                            </span>
                            <strong className="tabular-nums">{formatMoney(resolvedBuilding.serviceFee ?? 100000)}/tháng</strong>
                        </div>
                    </div>

                    {/* Nội thất có sẵn */}
                    <div className="space-y-2 border-t border-black/5 pt-4 dark:border-white/10">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-ink/60 dark:text-slate-400">
                            Nội thất & tiện nghi có sẵn
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {meta.features.map((feat) => (
                                <span
                                    key={feat}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-cream-card px-3 py-1 text-xs font-medium text-ink dark:bg-slate-800 dark:text-slate-200"
                                >
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                    {feat}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Cụm nút hành động nổi bật */}
                    {showActions && (
                        <div className="space-y-2.5 border-t border-black/5 pt-4 dark:border-white/10">
                            {isAvailable ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setContactIntent(contactIntent === "deposit" ? "" : "deposit")}
                                        className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                                    >
                                        <ShieldCheck className="h-4 w-4" />
                                        <span>Đặt cọc giữ phòng</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setContactIntent(contactIntent === "visit" ? "" : "visit")}
                                        className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-brand px-4 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft dark:border-emerald-400 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                                    >
                                        <CalendarCheck className="h-4 w-4" />
                                        <span>Đăng ký xem phòng trực tiếp</span>
                                    </button>
                                </>
                            ) : (
                                <p className="rounded-xl bg-amber-50 px-4 py-3 text-center text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
                                    Phòng này hiện không còn trống. Bạn có thể chọn các phòng đang trống khác cùng dãy trọ.
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Form liên hệ gửi thật về chủ trọ khi bấm 1 trong 2 nút CTA */}
                {showActions && contactIntent && isAvailable && (
                    <div className="rounded-2xl border border-brand/30 bg-white p-5 shadow-sm dark:border-emerald-400/30 dark:bg-slate-900">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-brand dark:text-emerald-300">
                                {contactIntent === "deposit" ? "Yêu cầu đặt cọc giữ phòng" : "Đăng ký lịch xem phòng"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setContactIntent("")}
                                className="cursor-pointer text-xs text-ink/60 hover:text-ink dark:text-slate-400"
                            >
                                Thu gọn
                            </button>
                        </div>
                        <ContactForm key={contactIntent} roomId={room._id} defaultMessage={defaultMessage} />
                    </div>
                )}
            </div>
        </div>
    );
}
