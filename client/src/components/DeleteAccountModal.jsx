import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Modal from "./Modal";
import InputField from "./InputField";
import Button from "./Button";

const DeleteAccountModal = ({ open, onClose }) => {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [deleting, setDeleting] = useState(false);

    const handleClose = () => {
        if (deleting) return;
        setPassword("");
        setError("");
        onClose();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!password) {
            setError("Vui lòng nhập mật khẩu để xác nhận");
            return;
        }

        setDeleting(true);
        setError("");
        try {
            await api("/auth/me", {
                method: "DELETE",
                body: { password },
            });
            logout();
            onClose();
            navigate("/", { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <Modal open={open} title="Xác nhận xóa tài khoản" onClose={handleClose}>
            <form onSubmit={handleSubmit} noValidate>
                <p className="mb-4 text-sm leading-relaxed opacity-85">
                    Thao tác này sẽ xóa tài khoản của bạn và không thể hoàn tác. Nếu bạn từng thuê phòng, họ tên, số điện thoại và lịch sử giao dịch vẫn được lưu cho chủ trọ. Bạn chỉ có thể xóa khi không còn hợp đồng đang hiệu lực và hóa đơn chưa thanh toán.
                </p>
                <InputField
                    label="Mật khẩu xác nhận"
                    name="deleteAccountPassword"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                    }}
                />
                {error && (
                    <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                        {error}
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" disabled={deleting} onClick={handleClose}>
                        Hủy
                    </Button>
                    <Button type="submit" variant="danger" disabled={deleting}>
                        {deleting ? "Đang xóa..." : "Xác nhận xóa"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

export default DeleteAccountModal;
