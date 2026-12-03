import { useParams, Link } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../context/AuthContext";
import Badge from "../components/Badge";
import ContactForm from "../components/ContactForm";
import Spinner from "../components/Spinner";
import { ChevronLeftIcon } from "../components/Icons";
import { formatMoney } from "../utils/format";
import ImageGallery from "../components/ImageGallery";

const STATUS = {
    available: ["Trống", "green"],
    occupied: ["Đang thuê", "yellow"],
    maintenance: ["Đang sửa", "red"],
};

const Row = ({ label, children }) => (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/10 py-3 last:border-b-0 dark:border-white/10">
        <dt className="text-sm opacity-70">{label}</dt>
        <dd className="text-right text-sm font-semibold tabular-nums">{children}</dd>
    </div>
);

const RoomDetail = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const { data, loading, error } = useFetch(`/rooms/${id}`);

    if (loading) return <Spinner />;
    if (error) {
        return (
            <div className="rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                <p className="mb-4 text-sm text-rose-700 dark:text-rose-300">{error}</p>
                <Link
                    to="/"
                    className="inline-flex min-h-10 items-center rounded-full bg-ink px-5 py-2 text-sm font-medium text-white transition-colors hover:opacity-85 dark:bg-cream dark:text-ink"
                >
                    Về trang chủ
                </Link>
            </div>
        );
    }

    const room = data.data;
    const [label, color] = STATUS[room.status] || ["", "gray"];
    const showContact = user?.role !== "owner";

    return (
        <div className="space-y-6">
            <div>
                <Link
                    to={user?.role === "owner" ? "/owner/buildings" : "/rooms"}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-cream-card px-4 py-2 text-sm font-medium transition-colors hover:opacity-80 dark:bg-slate-900"
                >
                    <ChevronLeftIcon className="h-4 w-4" />
                    <span>Quay lại</span>
                </Link>
            </div>

            <div className={showContact ? "grid gap-6 lg:grid-cols-5 lg:items-start" : "max-w-3xl space-y-6"}>
                <div className={showContact ? "space-y-6 lg:col-span-3" : "space-y-6"}>
                    <section className="rounded-3xl bg-cream-card p-4 dark:bg-slate-900">
                        <ImageGallery images={room.images} alt={`Ảnh phòng ${room.name}`} />
                    </section>
                    {room.buildingId?.images?.length > 0 && (
                        <section className="rounded-3xl bg-cream-card p-4 dark:bg-slate-900">
                            <h2 className="mb-3 text-lg font-bold">Ảnh dãy trọ</h2>
                            <ImageGallery images={room.buildingId.images} alt={`Ảnh ${room.buildingId.name}`} />
                        </section>
                    )}

                    <section className="rounded-3xl bg-pastel-pink p-6 text-ink dark:bg-pink-300/70 dark:text-ink">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h1 className="text-3xl font-bold tracking-tight">Phòng {room.name}</h1>
                            <Badge color={color}>{label}</Badge>
                        </div>
                        <p className="mt-4 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                            {formatMoney(room.price)}
                            <span className="text-base font-normal opacity-75">/tháng</span>
                        </p>
                        <p className="mt-2 text-sm opacity-80">
                            {room.area} m² · {room.buildingId?.name}
                        </p>
                    </section>

                    <section className="rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                        <h2 className="mb-3 text-lg font-bold tracking-tight">Thông tin chi tiết</h2>
                        <dl>
                            <Row label="Giá thuê">{formatMoney(room.price)}/tháng</Row>
                            <Row label="Tiền cọc">{formatMoney(room.deposit ?? 0)}</Row>
                            <Row label="Diện tích">{room.area} m²</Row>
                            <Row label="Dãy trọ">{room.buildingId?.name}</Row>
                            <Row label="Địa chỉ">{room.buildingId?.address}</Row>
                            <Row label="Giá điện">{formatMoney(room.buildingId?.electricPrice)}/số</Row>
                            <Row label="Giá nước">{formatMoney(room.buildingId?.waterPrice)}/số</Row>
                            <Row label="Phí dịch vụ">{formatMoney(room.buildingId?.serviceFee)}/tháng</Row>
                        </dl>

                        {room.description && (
                            <div className="mt-5 rounded-2xl bg-cream/80 p-4 text-sm leading-relaxed dark:bg-slate-950/60">
                                <p className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-60">Mô tả</p>
                                <p>{room.description}</p>
                            </div>
                        )}
                    </section>
                </div>

                {showContact && (
                    <section className="rounded-3xl bg-cream-card p-6 lg:col-span-2 dark:bg-slate-900">
                        <h2 className="mb-1 text-xl font-bold tracking-tight">Quan tâm phòng này?</h2>
                        <p className="mb-5 text-sm opacity-70">Để lại liên hệ để chủ trọ tư vấn chi tiết.</p>
                        {(room.buildingId?.ownerId?.phone || room.buildingId?.ownerId?.email) && (
                            <div className="mb-5 space-y-1 rounded-2xl bg-cream/80 p-4 text-sm dark:bg-slate-950/60">
                                <p className="font-semibold">{room.buildingId.ownerId.name}</p>
                                {room.buildingId.ownerId.phone && <p><a className="underline" href={`tel:${room.buildingId.ownerId.phone}`}>{room.buildingId.ownerId.phone}</a></p>}
                                {room.buildingId.ownerId.email && <p><a className="underline" href={`mailto:${room.buildingId.ownerId.email}`}>{room.buildingId.ownerId.email}</a></p>}
                            </div>
                        )}
                        <ContactForm roomId={room._id} />
                    </section>
                )}
            </div>
        </div>
    );
};

export default RoomDetail;
