import { useState, useMemo, useRef } from "react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Button from "../../components/Button";
import ReadingRow from "../../components/ReadingRow";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { GaugeIcon } from "../../components/Icons";
import { validateRow } from "../../utils/readingValidation";

const currentMonth = () => new Date().toISOString().slice(0, 7);

const Readings = () => {
    const [month, setMonth] = useState(currentMonth());
    const [values, setValues] = useState({});
    const [serverErrors, setServerErrors] = useState({});
    const [message, setMessage] = useState(null);
    const [saving, setSaving] = useState(false);

    const roomsRes = useFetch("/rooms?status=occupied&limit=100");
    const latestRes = useFetch(`/stats/latest-readings?month=${month}`);

    const rooms = useMemo(() => {
        const list = roomsRes.data?.data ?? [];
        const map = latestRes.data?.readings ?? {};
        const existingMap = latestRes.data?.existingInvoices ?? {};
        return list.map((r) => ({
            ...r,
            electricOld: map[r._id]?.electricOld ?? 0,
            waterOld: map[r._id]?.waterOld ?? 0,
            existingInvoice: existingMap[r._id] ?? null,
        }));
    }, [roomsRes.data, latestRes.data]);

    const inputRefs = useRef({});
    const registerInput = (key, el) => {
        if (el) inputRefs.current[key] = el;
        else delete inputRefs.current[key];
    };

    const results = useMemo(
        () =>
            rooms.map((room) =>
                room.existingInvoice
                    ? { room, empty: true, errors: {} }
                    : {
                          room,
                          ...validateRow({
                              electricOld: room.electricOld,
                              waterOld: room.waterOld,
                              ...values[room._id],
                          }),
                      }
            ),
        [rooms, values]
    );

    const pendingRooms = rooms.filter((r) => !r.existingInvoice);
    const invoicedCount = rooms.length - pendingRooms.length;
    const filled = results.filter((r) => !r.empty);
    const hasError = filled.some((r) => Object.keys(r.errors).length > 0);

    const handleMonthChange = (e) => {
        setMonth(e.target.value);
        setValues({});
        setServerErrors({});
        setMessage(null);
    };

    const handleChange = (roomId, field, value) => {
        setValues((prev) => ({ ...prev, [roomId]: { ...prev[roomId], [field]: value } }));
        setServerErrors((prev) => ({ ...prev, [roomId]: "" }));
    };

    const handleSave = async () => {
        if (saving) return;
        setMessage(null);

        if (filled.length === 0) {
            setMessage({ text: "Chưa nhập dòng nào.", ok: false });
            return;
        }
        if (hasError) {
            setMessage({ text: "Còn dòng nhập sai, hãy sửa các ô màu đỏ trước khi lưu.", ok: false });
            const firstBad = filled.find((r) => Object.keys(r.errors).length > 0);
            if (firstBad) {
                const field = firstBad.errors.electricNew ? "electricNew" : "waterNew";
                inputRefs.current[`${firstBad.room._id}:${field}`]?.focus();
            }
            return;
        }

        setSaving(true);
        const errs = {};
        let success = 0;
        for (const { room } of filled) {
            try {
                await api("/invoices", {
                    method: "POST",
                    body: {
                        roomId: room._id,
                        month,
                        electricOld: room.electricOld,
                        waterOld: room.waterOld,
                        electricNew: Number(values[room._id].electricNew),
                        waterNew: Number(values[room._id].waterNew),
                    },
                });
                success += 1;
            } catch (err) {
                errs[room._id] = err.message;
            }
        }
        setServerErrors(errs);

        setValues((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => errs[id])));
        setSaving(false);
        setMessage({
            text: `Đã tạo ${success} hóa đơn nháp${Object.keys(errs).length ? `, ${Object.keys(errs).length} phòng lỗi` : ""}.`,
            ok: Object.keys(errs).length === 0,
        });
        if (success > 0) latestRes.refetch();
    };

    const loadError = roomsRes.error || latestRes.error;
    const loading = roomsRes.loading || latestRes.loading;

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="month" className="text-sm font-medium opacity-75">
                        Tháng:
                    </label>
                    <input
                        id="month"
                        type="month"
                        value={month}
                        onChange={handleMonthChange}
                        className="min-h-10 rounded-xl border border-black/10 bg-white/70 px-4 py-2 text-sm text-ink tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20"
                    />
                </div>
                <p className="text-xs opacity-70 tabular-nums">
                    {invoicedCount > 0
                        ? `Đã có hóa đơn: ${invoicedCount} / ${rooms.length} phòng · Đang nhập mới: ${filled.length}`
                        : `Đã nhập ${filled.length} / ${rooms.length} phòng`}
                </p>
            </div>

            {loadError && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {loadError}
                </p>
            )}

            {loading ? (
                <Spinner />
            ) : !loadError && rooms.length === 0 ? (
                <EmptyState
                    icon={<GaugeIcon className="h-6 w-6" />}
                    title="Chưa có phòng nào đang thuê."
                />
            ) : (
                <section className="overflow-hidden rounded-3xl bg-cream-card p-5 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[680px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-black/10 text-xs uppercase tracking-wide opacity-60 dark:border-white/10">
                                    <th className="px-3 pb-3 font-medium">Phòng</th>
                                    <th className="px-3 pb-3 font-medium">Điện cũ</th>
                                    <th className="px-3 pb-3 font-medium">Điện mới</th>
                                    <th className="px-3 pb-3 font-medium">Đã dùng</th>
                                    <th className="px-3 pb-3 font-medium">Nước cũ</th>
                                    <th className="px-3 pb-3 font-medium">Nước mới</th>
                                    <th className="px-3 pb-3 font-medium">Đã dùng</th>
                                    <th className="px-3 pb-3 font-medium">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black/10 dark:divide-white/10">
                                {results.map(({ room, errors }) => (
                                    <ReadingRow
                                        key={room._id}
                                        room={room}
                                        values={values[room._id]}
                                        errors={errors}
                                        serverError={serverErrors[room._id]}
                                        onChange={handleChange}
                                        registerInput={registerInput}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {message && (
                <p
                    className={`rounded-2xl px-4 py-3 text-sm ${
                        message.ok
                            ? "bg-pastel-green/25 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-200"
                            : "bg-rose-200/70 text-rose-950 dark:bg-rose-500/20 dark:text-rose-200"
                    }`}
                >
                    {message.text}
                </p>
            )}

            <div>
                <Button onClick={handleSave} disabled={saving || pendingRooms.length === 0}>
                    {saving
                        ? "Đang lưu..."
                        : rooms.length > 0 && pendingRooms.length === 0
                          ? "Đã lập đủ hóa đơn tháng này"
                          : "Lưu hóa đơn"}
                </Button>
            </div>
        </div>
    );
};

export default Readings;
