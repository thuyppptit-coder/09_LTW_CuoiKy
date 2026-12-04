import { useState } from "react";
import Modal from "./Modal";
import InputField from "./InputField";
import Button from "./Button";
import ImageUploader from "./ImageUploader";

const FIELDS = [
    ["name", "Tên dãy trọ", "text", "VD: Dãy trọ A"],
    ["address", "Địa chỉ", "text", "VD: 12 Trần Phú, Hà Đông, Hà Nội"],
    ["electricPrice", "Đơn giá điện (đ/số)", "number", "VD: 3500"],
    ["waterPrice", "Đơn giá nước (đ/số)", "number", "VD: 15000"],
    ["serviceFee", "Phí dịch vụ (đ/tháng)", "number", "VD: 100000"],
    ["description", "Mô tả (không bắt buộc)", "text", "VD: Gần trường, có chỗ để xe..."],
];

const BuildingFormModal = ({ building, onClose, onSubmit }) => {
    const [form, setForm] = useState({
        name: building?.name ?? "",
        address: building?.address ?? "",
        electricPrice: building?.electricPrice ?? 3500,
        waterPrice: building?.waterPrice ?? 15000,
        serviceFee: building?.serviceFee ?? 0,
        description: building?.description ?? "",
    });
    const [existingImages, setExistingImages] = useState(building?.images ?? []);
    const [error, setError] = useState("");
    const [imageError, setImageError] = useState("");
    const [images, setImages] = useState([]);
    const [saving, setSaving] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleRemoveExisting = (removeIndex) => {
        setImageError("");
        setExistingImages((prev) => prev.filter((_, index) => index !== removeIndex));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim() || !form.address.trim()) {
            setError("Vui lòng nhập đầy đủ tên và địa chỉ dãy trọ");
            return;
        }
        if (
            form.electricPrice === "" ||
            !Number.isFinite(Number(form.electricPrice)) ||
            Number(form.electricPrice) < 0 ||
            form.waterPrice === "" ||
            !Number.isFinite(Number(form.waterPrice)) ||
            Number(form.waterPrice) < 0 ||
            form.serviceFee === "" ||
            !Number.isFinite(Number(form.serviceFee)) ||
            Number(form.serviceFee) < 0
        ) {
            setError("Đơn giá điện, nước và phí dịch vụ phải là số không âm");
            return;
        }
        if (imageError) return;
        setSaving(true);
        setError("");
        try {
            await onSubmit(
                {
                    name: form.name.trim(),
                    address: form.address.trim(),
                    electricPrice: Number(form.electricPrice),
                    waterPrice: Number(form.waterPrice),
                    serviceFee: Number(form.serviceFee),
                    description: form.description.trim(),
                },
                images,
                existingImages
            );
        } catch (err) {
            setError(err.message);
            setSaving(false);
        }
    };

    return (
        <Modal open title={building ? "Sửa dãy trọ" : "Thêm dãy trọ"} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                {FIELDS.map(([name, label, type, placeholder]) => (
                    <InputField
                        key={name}
                        label={label}
                        name={name}
                        type={type}
                        placeholder={placeholder}
                        min={type === "number" ? 0 : undefined}
                        value={form[name]}
                        onChange={handleChange}
                    />
                ))}
                <ImageUploader
                    existingImages={existingImages}
                    files={images}
                    onChange={setImages}
                    onRemoveExisting={building ? handleRemoveExisting : undefined}
                    onError={setImageError}
                    label="Ảnh dãy trọ (tối đa 3 ảnh, 2MB/ảnh)"
                />
                {imageError && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{imageError}</p>}
                {error && (
                    <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-2.5 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                        {error}
                    </p>
                )}
                <div className="mt-5 flex justify-end gap-2">
                    <Button variant="secondary" onClick={onClose} disabled={saving}>Hủy</Button>
                    <Button type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</Button>
                </div>
            </form>
        </Modal>
    );
};

export default BuildingFormModal;
