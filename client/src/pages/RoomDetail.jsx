import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../context/AuthContext";
import Button from "../components/Button";
import RoomDetailView from "../components/RoomDetailView";
import Spinner from "../components/Spinner";
import { formatDate, formatMoney, formatMonth } from "../utils/format";
import { getCurrentRent, hasUpcomingRent } from "../utils/rent";

const InfoRow = ({ label, children }) => (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/10 py-2.5 last:border-b-0 dark:border-white/10">
        <dt className="text-sm opacity-70">{label}</dt>
        <dd className="text-right text-sm font-semibold tabular-nums">{children}</dd>
    </div>
);

const RoomDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { data, loading, error } = useFetch(`/rooms/${id}`);

    if (loading) return <Spinner />;
    if (error || !data?.data) {
        return (
            <div className="rounded-xl bg-cream-card p-6 dark:bg-slate-900">
                <p className="mb-4 text-sm text-rose-700 dark:text-rose-300">
                    {error || "Không tìm thấy phòng."}
                </p>
                <Link
                    to={user?.role === "owner" ? "/owner/rooms" : "/"}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>{user?.role === "owner" ? "Quay lại danh sách phòng" : "Về trang chủ"}</span>
                </Link>
            </div>
        );
    }

    const room = data.data;
    const isOwner = user?.role === "owner";
    const contract = room.activeContract;
    const backTo = room.buildingId?._id ? `/buildings/${room.buildingId._id}` : "/rooms";

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                {isOwner ? (
                    <Button
                        variant="secondary"
                        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/owner/rooms"))}
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Quay lại</span>
                    </Button>
                ) : (
                    <Link
                        to={backTo}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-emerald-400"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>
                            {room.buildingId?.name
                                ? `Quay lại ${room.buildingId.name}`
                                : "Quay lại danh sách phòng"}
                        </span>
                    </Link>
                )}

                {isOwner && room.status === "available" && (
                    <Button onClick={() => navigate("/owner/contracts", { state: { roomId: room._id } })}>
                        Tạo hợp đồng cho phòng này
                    </Button>
                )}
            </div>

            {isOwner && contract && (
                <section className="rounded-xl bg-cream-card p-5 dark:bg-slate-900">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-bold tracking-tight">Hợp đồng đang hiệu lực</h2>
                        <Link
                            to="/owner/contracts"
                            className="text-sm font-semibold text-brand hover:underline dark:text-emerald-400"
                        >
                            Quản lý hợp đồng →
                        </Link>
                    </div>
                    <dl>
                        <InfoRow label="Người thuê">{contract.tenantId?.name || "—"}</InfoRow>
                        {contract.tenantId?.phone && (
                            <InfoRow label="Số điện thoại">
                                <a href={`tel:${contract.tenantId.phone}`} className="underline">
                                    {contract.tenantId.phone}
                                </a>
                            </InfoRow>
                        )}
                        {contract.tenantId?.email && <InfoRow label="Email">{contract.tenantId.email}</InfoRow>}
                        <InfoRow label="Thời hạn">
                            {formatDate(contract.startDate)} → {formatDate(contract.endDate)}
                        </InfoRow>
                        <InfoRow label="Giá thuê hợp đồng">{formatMoney(getCurrentRent(contract))}/tháng</InfoRow>
                        {hasUpcomingRent(contract) && (
                            <InfoRow label={`Giá từ ${formatMonth(contract.nextRentFrom)}`}>
                                {formatMoney(contract.nextRent)}/tháng
                            </InfoRow>
                        )}
                        <InfoRow label="Tiền cọc giữ">{formatMoney(contract.deposit ?? 0)}</InfoRow>
                    </dl>
                </section>
            )}

            <RoomDetailView room={room} showActions={!isOwner} />
        </div>
    );
};

export default RoomDetail;
