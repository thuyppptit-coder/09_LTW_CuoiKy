import { useState, useMemo, useRef } from "react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Button from "../../components/Button";
import ReadingRow from "../../components/ReadingRow";
import { validateRow } from "../../utils/readingValidation";

const currentMonth = () => new Date().toISOString().slice(0, 7);

const Readings = () => {
    const [month, setMonth] = useState(currentMonth());
    const [values, setValues] = useState({});
    const [serverErrors, setServerErrors] = useState({});
    const [message, setMessage] = useState(null);
    const [saving, setSaving] = useState(false);

    // Phòng đang thuê (API của B) + chỉ số cũ lấy từ hóa đơn các tháng trước (API của C)
    const roomsRes = useFetch("/rooms?status=occupied&limit=100");
    const latestRes = useFetch(`/stats/latest-readings?month=${month}`);

    const rooms = useMemo(() => {
        const list = roomsRes.data?.data ?? [];
        const map = latestRes.data?.readings ?? {};
        return list.map((r) => ({
            ...r,
            electricOld: map[r._id]?.electricOld ?? 0,
            waterOld: map[r._id]?.waterOld ?? 0,
        }));
    }, [roomsRes.data, latestRes.data]);

    const inputRefs = useRef({});
    const registerInput = (key, el) => {
        if (el) inputRefs.current[key] = el;
        else delete inputRefs.current[key];
    };

    const results = useMemo(
        () =>
            rooms.map((room) => ({
                room,
                ...validateRow({
                    electricOld: room.electricOld,
                    waterOld: room.waterOld,
                    ...values[room._id],
                }),
            })),
        [rooms, values]
    );

    const filled = results.filter((r) => !r.empty);
    const hasError = filled.some((r) => Object.keys(r.errors).length > 0);

    const handleMonthChange = (e) => {
        setMonth(e.target.value);
        // Đổi tháng thì bỏ số đã gõ, tránh lưu nhầm vào tháng khác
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

        // Giữ lại các dòng lỗi để sửa, bỏ các dòng đã lưu thành công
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
        <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <label htmlFor="month" className="text-sm font-medium">Tháng:</label>
                <input
                    id="month"
                    type="month"
                    value={month}
                    onChange={handleMonthChange}
                    className="rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800"
                />
            </div>

            {loadError && <p className="mb-3 text-sm text-red-600">{loadError}</p>}
            {loading && <p className="mb-3 text-sm text-gray-500">Đang tải danh sách phòng...</p>}
            {!loading && !loadError && rooms.length === 0 && (
                <p className="mb-3 text-gray-500">Chưa có phòng nào đang thuê.</p>
            )}

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="text-gray-500">
                            <th className="px-2 py-2">Phòng</th>
                            <th className="px-2 py-2">Điện cũ</th>
                            <th className="px-2 py-2">Điện mới</th>
                            <th className="px-2 py-2">Đã dùng</th>
                            <th className="px-2 py-2">Nước cũ</th>
                            <th className="px-2 py-2">Nước mới</th>
                            <th className="px-2 py-2">Đã dùng</th>
                            <th className="px-2 py-2">Server</th>
                        </tr>
                    </thead>
                    <tbody>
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

            {message && (
                <p className={`mt-3 text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.text}</p>
            )}

            <Button className="mt-4" onClick={handleSave}>
                {saving ? "Đang lưu..." : "Lưu hóa đơn"}
            </Button>
        </div>
    );
};

export default Readings;