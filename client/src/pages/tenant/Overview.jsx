import useFetch from "../../hooks/useFetch";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { RoomIcon, ContractIcon, WalletIcon } from "../../components/Icons";
import { formatMoney, formatDate } from "../../utils/format";

const Row = ({ label, children }) => (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/10 py-3 last:border-b-0 dark:border-white/10">
        <dt className="text-sm opacity-70">{label}</dt>
        <dd className="text-right text-sm font-semibold tabular-nums">{children}</dd>
    </div>
);

const Overview = () => {
    const { data, loading, error } = useFetch("/tenant/overview");

    if (loading) return <Spinner />;
    if (error) {
        return (
            <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                {error}
            </p>
        );
    }

    const contract = data?.contract;
    if (!contract) {
        return (
            <EmptyState
                icon={<ContractIcon className="h-6 w-6" />}
                title="Bạn chưa có hợp đồng thuê phòng nào."
                description="Vui lòng liên hệ chủ trọ để được tạo hợp đồng."
            />
        );
    }

    const room = contract.roomId;
    if (!room) {
        return (
            <EmptyState
                icon={<RoomIcon className="h-6 w-6" />}
                title="Không tìm thấy thông tin phòng của hợp đồng hiện tại."
            />
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl bg-pastel-pink p-6 text-ink dark:bg-pink-300/70 dark:text-ink">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium opacity-75">Tiền thuê hàng tháng</p>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/55 text-ink">
                            <WalletIcon className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                        {formatMoney(contract.rent)}
                    </p>
                    <p className="mt-1 text-xs opacity-70">Phòng {room.name}</p>
                </div>

                <div className="rounded-3xl bg-pastel-yellow p-6 text-ink dark:bg-yellow-300/70 dark:text-ink">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium opacity-75">Tiền cọc</p>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/55 text-ink">
                            <ContractIcon className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                        {formatMoney(contract.deposit)}
                    </p>
                    <p className="mt-1 text-xs opacity-70">{room.area} m² · {room.buildingId?.name}</p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <section className="rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                    <div className="mb-3 flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-pastel-blue text-ink dark:bg-blue-300/60">
                            <RoomIcon className="h-5 w-5" />
                        </span>
                        <h2 className="text-xl font-bold tracking-tight">Phòng đang thuê</h2>
                    </div>
                    <dl>
                        <Row label="Phòng">{room.name}</Row>
                        <Row label="Dãy trọ">{room.buildingId?.name}</Row>
                        <Row label="Địa chỉ">{room.buildingId?.address}</Row>
                        <Row label="Diện tích">{room.area} m²</Row>
                    </dl>
                </section>

                <section className="rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                    <div className="mb-3 flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-pastel-pink text-ink dark:bg-pink-300/70">
                            <ContractIcon className="h-5 w-5" />
                        </span>
                        <h2 className="text-xl font-bold tracking-tight">Hợp đồng</h2>
                    </div>
                    <dl>
                        <Row label="Ngày bắt đầu">{formatDate(contract.startDate)}</Row>
                        <Row label="Ngày kết thúc">{contract.endDate ? formatDate(contract.endDate) : "Không thời hạn"}</Row>
                        <Row label="Tiền thuê">{formatMoney(contract.rent)} / tháng</Row>
                        <Row label="Tiền cọc">{formatMoney(contract.deposit)}</Row>
                    </dl>
                </section>
            </div>
        </div>
    );
};

export default Overview;
