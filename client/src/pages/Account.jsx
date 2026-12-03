import { useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import InputField from "../components/InputField";
import Button from "../components/Button";
import Badge from "../components/Badge";
import { UserIcon, LockIcon } from "../components/Icons";

const emptyPwdForm = { currentPassword: "", newPassword: "", confirmPassword: "" };

const validatePassword = ({ currentPassword, newPassword, confirmPassword }) => {
    const errors = {};
    if (!currentPassword) errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại";
    if (newPassword.length < 6) errors.newPassword = "Mật khẩu mới tối thiểu 6 ký tự";
    else if (newPassword === currentPassword) errors.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại";
    if (confirmPassword !== newPassword) errors.confirmPassword = "Mật khẩu nhập lại không khớp";
    return errors;
};

const InfoRow = ({ label, children }) => (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/10 py-3 last:border-b-0 dark:border-white/10">
        <dt className="text-sm opacity-70">{label}</dt>
        <dd className="text-right text-sm font-semibold tabular-nums">{children}</dd>
    </div>
);

export const ProfilePage = () => {
    const { user } = useAuth();
    const roleLabel = user?.role === "owner" ? "Chủ trọ" : "Người thuê";

    return (
        <div className="max-w-2xl">
            <section className="rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pastel-blue text-ink dark:bg-blue-300/60">
                            <UserIcon className="h-6 w-6" />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold tracking-tight">{user?.name}</h2>
                            <p className="text-xs opacity-65">Thông tin tài khoản cá nhân</p>
                        </div>
                    </div>
                    <Badge color={user?.role === "owner" ? "yellow" : "blue"}>{roleLabel}</Badge>
                </div>

                <dl>
                    <InfoRow label="Họ và tên">{user?.name || "—"}</InfoRow>
                    <InfoRow label="Email">{user?.email || "—"}</InfoRow>
                    <InfoRow label="Số điện thoại">{user?.phone || "Chưa cập nhật"}</InfoRow>
                    <InfoRow label="Vai trò">{roleLabel}</InfoRow>
                </dl>
            </section>
        </div>
    );
};

export const ChangePasswordPage = () => {
    const [pwdForm, setPwdForm] = useState(emptyPwdForm);
    const [pwdErrors, setPwdErrors] = useState({});
    const [pwdStatus, setPwdStatus] = useState({ type: "", message: "" });
    const [savingPwd, setSavingPwd] = useState(false);

    const handlePwdChange = (e) => {
        const { name, value } = e.target;
        setPwdForm((prev) => ({ ...prev, [name]: value }));
        setPwdErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        const found = validatePassword(pwdForm);
        setPwdErrors(found);
        if (Object.keys(found).length > 0) return;

        setSavingPwd(true);
        setPwdStatus({ type: "", message: "" });
        try {
            const res = await api("/auth/change-password", {
                method: "PATCH",
                body: {
                    currentPassword: pwdForm.currentPassword,
                    newPassword: pwdForm.newPassword,
                },
            });
            setPwdForm(emptyPwdForm);
            setPwdStatus({ type: "success", message: res.message || "Đổi mật khẩu thành công" });
        } catch (err) {
            setPwdStatus({ type: "error", message: err.message });
        } finally {
            setSavingPwd(false);
        }
    };

    return (
        <div className="max-w-2xl">
            <section className="rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                <div className="mb-5 flex items-center gap-3.5">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pastel-yellow text-ink dark:bg-yellow-300/70">
                        <LockIcon className="h-6 w-6" />
                    </span>
                    <div>
                        <h2 className="text-xl font-bold tracking-tight">Đổi mật khẩu</h2>
                        <p className="text-sm opacity-70">Cập nhật mật khẩu mới để bảo vệ tài khoản của bạn.</p>
                    </div>
                </div>

                <form onSubmit={handleChangePassword} noValidate>
                    <InputField
                        label="Mật khẩu hiện tại"
                        name="currentPassword"
                        type="password"
                        autoComplete="current-password"
                        value={pwdForm.currentPassword}
                        onChange={handlePwdChange}
                        error={pwdErrors.currentPassword}
                    />
                    <InputField
                        label="Mật khẩu mới"
                        name="newPassword"
                        type="password"
                        autoComplete="new-password"
                        value={pwdForm.newPassword}
                        onChange={handlePwdChange}
                        error={pwdErrors.newPassword}
                    />
                    <InputField
                        label="Nhập lại mật khẩu mới"
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        value={pwdForm.confirmPassword}
                        onChange={handlePwdChange}
                        error={pwdErrors.confirmPassword}
                    />

                    {pwdStatus.message && (
                        <p
                            className={`mb-4 rounded-2xl px-4 py-3 text-sm ${
                                pwdStatus.type === "success"
                                    ? "bg-pastel-green/25 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-200"
                                    : "bg-rose-200/70 text-rose-950 dark:bg-rose-500/20 dark:text-rose-200"
                            }`}
                        >
                            {pwdStatus.message}
                        </p>
                    )}

                    <Button type="submit" disabled={savingPwd}>
                        {savingPwd ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                    </Button>
                </form>
            </section>
        </div>
    );
};

export default ProfilePage;
