import { useState } from "react";
import Modal from "./Modal";
import InputField from "./InputField";
import Button from "./Button";

const FIELDS = [
    ["name", "Tên dãy trọ", "text"],
    ["address", "Địa chỉ", "text"],
    ["electricPrice", "Đơn giá điện (đ/số)", "number"],
    ["waterPrice", "Đơn giá nước (đ/số)", "number"],
    ["serviceFee", "Phí dịch vụ (đ/tháng)", "number"],
];

const BuildingFormModal = ({ building, onClose, onSubmit }) => {
    const [form, setForm] = useState({
        name: building?.name ?? "",
        address: building?.address ?? "",
        electricPrice: building?.electricPrice ?? 3500,
        waterPrice: building?.waterPrice ?? 15000,
        serviceFee: building?.serviceFee ?? 0,
    });
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim() || !form.address.trim()) {
            setError("Vui lòng nhập tên và địa chỉ");
            return;
        }
        setSaving(true);
        try {
            await onSubmit({
                ...form,
                electricPrice: Number(form.electricPrice),
                waterPrice: Number(form.waterPrice),
                serviceFee: Number(form.serviceFee),
            });
        } catch (err) {
            setError(err.message);
            setSaving(false);
        }
    };

    return (
        <Modal open title={building ? "Sửa dãy trọ" : "Thêm dãy trọ"} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                {FIELDS.map(([name, label, type]) => (
                    <InputField
                        key={name}
                        label={label}
                        name={name}
                        type={type}
                        min={type === "number" ? 0 : undefined}
                        value={form[name]}
                        onChange={handleChange}
                    />
                ))}
                {error && (
                    <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-2.5 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                        {error}
                    </p>
                )}
                <div className="mt-5 flex justify-end gap-2">
                    <Button variant="secondary" onClick={onClose}>Hủy</Button>
                    <Button type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</Button>
                </div>
            </form>
        </Modal>
    );
};

export default BuildingFormModal;
