import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRightIcon, MapPinIcon } from "./Icons";
import { formatMoney } from "../utils/format";
import { imageUrl } from "../utils/imageUrl";

const FALLBACK_THEMES = {
    pink: "from-emerald-50 via-teal-50 to-amber-50 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-800",
    blue: "from-sky-50 via-emerald-50 to-stone-100 dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-800",
    yellow: "from-amber-50 via-orange-50 to-emerald-50 dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-800",
    cream: "from-stone-100 via-emerald-50 to-amber-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800",
};

const RoomPlaceholder = ({ room, tone }) => (
    <div
        className={`relative flex h-full w-full flex-col justify-between bg-gradient-to-br p-5 ${
            FALLBACK_THEMES[tone] ?? FALLBACK_THEMES.pink
        }`}
    >
        <div className="flex justify-end">
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-ink/70 dark:bg-slate-900/70 dark:text-slate-300">
                {room.buildingId?.name || "Nhà trọ"}
            </span>
        </div>
        <div className="my-auto flex items-center justify-center opacity-80">
            <svg viewBox="0 0 120 72" className="h-20 w-32 text-brand/35 dark:text-emerald-400/35" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="14" y="18" width="92" height="44" rx="8" />
                <path d="M26 62V44a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v18" />
                <rect x="74" y="28" width="20" height="16" rx="3" />
                <path d="M26 36h40" strokeDasharray="4 4" />
            </svg>
        </div>
        <p className="text-xs font-semibold tracking-wide text-ink/60 dark:text-slate-400">
            Phòng {room.name} · {room.area} m²
        </p>
    </div>
);

const RoomCard = ({ room, to, tone = "pink" }) => {
    const rawImage = room.images?.[0] || room.buildingId?.images?.[0] || "";
    const [imgFailed, setImgFailed] = useState(false);
    const hasImage = Boolean(rawImage) && !imgFailed;

    return (
        <article className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-black/10 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-900">
            <div>
                <div className="relative h-48 w-full overflow-hidden bg-cream-card dark:bg-slate-800">
                    {hasImage ? (
                        <img
                            src={imageUrl(rawImage, 600)}
                            alt={`Phòng ${room.name}`}
                            loading="lazy"
                            decoding="async"
                            onError={() => setImgFailed(true)}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                    ) : (
                        <RoomPlaceholder room={room} tone={tone} />
                    )}

                    {room.status === "available" && (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-brand shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-emerald-300">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            <span>Đang trống</span>
                        </span>
                    )}
                    <span className="absolute top-3 right-3 rounded-full bg-ink/80 px-3 py-1 text-xs font-semibold text-white tabular-nums backdrop-blur-xs">
                        {room.area} m²
                    </span>
                </div>

                <div className="p-5">
                    {room.buildingId?.address && (
                        <p className="flex items-center gap-1.5 truncate text-xs text-ink/65 dark:text-slate-400">
                            <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-brand dark:text-emerald-400" />
                            <span className="truncate">{room.buildingId.address}</span>
                        </p>
                    )}

                    <h3 className="mt-1.5 text-lg font-bold tracking-tight text-ink dark:text-slate-100">
                        Phòng {room.name}
                        {room.buildingId?.name ? ` · ${room.buildingId.name}` : ""}
                    </h3>

                    {room.description && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink/70 dark:text-slate-400">
                            {room.description}
                        </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-black/5 pt-3.5 dark:border-white/10">
                        <div>
                            <p className="text-xl font-bold tracking-tight text-brand tabular-nums dark:text-emerald-400">
                                {formatMoney(room.price)}
                                <span className="text-xs font-normal text-ink/60 dark:text-slate-400">/tháng</span>
                            </p>
                            <p className="mt-0.5 text-xs text-ink/65 tabular-nums dark:text-slate-400">
                                Tiền cọc: <strong className="font-semibold text-ink dark:text-slate-200">{formatMoney(room.deposit ?? 0)}</strong>
                            </p>
                        </div>

                        <Link
                            to={to || `/rooms/${room._id}`}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                        >
                            <span>Xem chi tiết</span>
                            <ArrowRightIcon className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </div>
            </div>
        </article>
    );
};

export default RoomCard;
