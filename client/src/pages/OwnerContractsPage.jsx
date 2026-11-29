import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import api from "../services/api";
import { fetchRooms } from "../features/rooms/roomSlice";
import { createContract, endContract, fetchContracts } from "../features/contracts/contractSlice";
import ContractCard from "../components/ContractCard";
import Button from "../components/Button";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import { ContractIcon } from "../components/Icons";

const fieldClass =
    "min-h-10 w-full rounded-xl border border-black/10 bg-white/70 px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20";

const emptyForm = { roomId: "", tenantId: "", startDate: "", endDate: "", deposit: "", rent: "" };

export default function OwnerContractsPage() {
    const dispatch = useDispatch();
    const { items: rooms } = useSelector((state) => state.rooms);
    const { items: contracts, loading, error } = useSelector((state) => state.contracts);
    const [tenants, setTenants] = useState([]);
    const [tenantError, setTenantError] = useState("");
    const [form, setForm] = useState(emptyForm);

    useEffect(() => {
        dispatch(fetchRooms({ status: "available", limit: 100 }));
        dispatch(fetchContracts());

        api("/users?role=tenant")
            .then((res) => setTenants(res.data || []))
            .catch((err) => setTenantError(err.message || "Không thể tải danh sách người thuê"));
    }, [dispatch]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const result = await dispatch(
            createContract({
                ...form,
                deposit: Number(form.deposit || 0),
                rent: form.rent ? Number(form.rent) : undefined,
            })
        );
        if (createContract.fulfilled.match(result)) {
            dispatch(fetchRooms({ status: "available", limit: 100 }));
            dispatch(fetchContracts());
            setForm(emptyForm);
        }
    };

    const handleEnd = async (contractId) => {
        const result = await dispatch(endContract(contractId));
        if (endContract.fulfilled.match(result)) {
            dispatch(fetchRooms({ status: "available", limit: 100 }));
            dispatch(fetchContracts());
        }
    };

    return (
        <div className="space-y-6">
            {error && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {error}
                </p>
            )}
            {tenantError && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {tenantError}
                </p>
            )}

            <section className="rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                <h2 className="mb-4 text-lg font-bold tracking-tight">Tạo hợp đồng mới</h2>
                <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="roomId" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                            Phòng
                        </label>
                        <select
                            id="roomId"
                            className={fieldClass}
                            value={form.roomId}
                            onChange={(e) => setForm({ ...form, roomId: e.target.value })}
                            required
                        >
                            <option value="">-- Chọn phòng trống --</option>
                            {rooms.map((r) => (
                                <option key={r._id} value={r._id}>
                                    Phòng {r.name} - {r.price.toLocaleString()} đ
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="tenantId" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                            Người thuê
                        </label>
                        <select
                            id="tenantId"
                            className={fieldClass}
                            value={form.tenantId}
                            onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
                            required
                        >
                            <option value="">-- Chọn người thuê --</option>
                            {tenants.map((t) => (
                                <option key={t._id} value={t._id}>
                                    {t.name} ({t.email})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="startDate" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                            Ngày bắt đầu
                        </label>
                        <input
                            id="startDate"
                            type="date"
                            className={fieldClass}
                            value={form.startDate}
                            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="endDate" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                            Ngày kết thúc
                        </label>
                        <input
                            id="endDate"
                            type="date"
                            className={fieldClass}
                            value={form.endDate}
                            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="deposit" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                            Tiền cọc
                        </label>
                        <input
                            id="deposit"
                            type="number"
                            className={`${fieldClass} tabular-nums`}
                            placeholder="Tiền cọc"
                            value={form.deposit}
                            onChange={(e) => setForm({ ...form, deposit: e.target.value })}
                        />
                    </div>

                    <div>
                        <label htmlFor="rent" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                            Tiền thuê/tháng
                        </label>
                        <input
                            id="rent"
                            type="number"
                            className={`${fieldClass} tabular-nums`}
                            placeholder="Mặc định theo giá phòng"
                            value={form.rent}
                            onChange={(e) => setForm({ ...form, rent: e.target.value })}
                        />
                    </div>

                    <div className="pt-1 sm:col-span-2">
                        <Button type="submit">Tạo hợp đồng</Button>
                    </div>
                </form>
            </section>

            <section className="space-y-3">
                <h2 className="text-lg font-bold tracking-tight">Danh sách hợp đồng</h2>
                {loading ? (
                    <Spinner />
                ) : contracts.length === 0 ? (
                    <EmptyState
                        icon={<ContractIcon className="h-6 w-6" />}
                        title="Chưa có hợp đồng nào."
                    />
                ) : (
                    <ul className="space-y-3">
                        {contracts.map((c) => (
                            <ContractCard key={c._id} contract={c} onEnd={handleEnd} />
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
