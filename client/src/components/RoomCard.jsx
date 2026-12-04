import { Link } from "react-router-dom";
import { ChevronRightIcon } from "./Icons";
import { formatMoney } from "../utils/format";
import { imageUrl } from "../utils/imageUrl";
import heroImage from "../assets/hero.png";

const TONES = {
    pink: "bg-pastel-pink text-ink dark:bg-pink-300/70 dark:text-ink",
    blue: "bg-pastel-blue text-ink dark:bg-blue-300/60 dark:text-ink",
    yellow: "bg-pastel-yellow text-ink dark:bg-yellow-300/70 dark:text-ink",
    cream: "bg-cream-card text-ink dark:bg-slate-900 dark:text-slate-100",
};

const RoomCard = ({ room, to, tone = "pink" }) => (
    <article
        className={`flex flex-col justify-between rounded-3xl p-6 transition-colors ${TONES[tone] ?? TONES.pink}`}
    >
        <div>
            <img
                src={room.images?.[0] ? imageUrl(room.images[0]) : heroImage}
                alt={`Phòng ${room.name}`}
                onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = heroImage;
                }}
                className="mb-4 h-44 w-full rounded-2xl object-cover"
            />
            <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-bold tracking-tight">Phòng {room.name}</h3>
                <span className="shrink-0 rounded-full bg-white/60 px-3 py-1 text-xs font-semibold text-ink tabular-nums">
                    {room.area} m²
                </span>
            </div>

            <p className="mt-4 text-3xl font-bold tracking-tight tabular-nums">
                {formatMoney(room.price)}
                <span className="text-sm font-normal opacity-75">/tháng</span>
            </p>
            <p className="mt-2 text-sm font-medium tabular-nums">Tiền cọc: {formatMoney(room.deposit ?? 0)}</p>

            <div className="mt-4 space-y-1 text-sm">
                {room.buildingId?.name && <p className="font-medium opacity-85">{room.buildingId.name}</p>}
                {room.buildingId?.address && <p className="opacity-70">{room.buildingId.address}</p>}
            </div>
        </div>

        <div className="mt-6">
            <Link
                to={to || `/rooms/${room._id}`}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-ink px-5 py-2 text-sm font-medium text-white transition-colors hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
            >
                <span>Xem chi tiết</span>
                <ChevronRightIcon className="h-4 w-4" />
            </Link>
        </div>
    </article>
);

export default RoomCard;
