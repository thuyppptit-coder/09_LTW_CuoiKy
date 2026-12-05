import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import InputField from "../components/InputField";
import Button from "../components/Button";
import { RegisterIcon } from "../components/Icons";

const validate = ({ name, email, password, confirm, phone }) => {
    const errors = {};
    if (!name.trim()) errors.name = "Vui lòng nhập họ tên";
    if (!email.trim()) errors.email = "Vui lòng nhập email";
    else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Email không hợp lệ";
    if (password.length < 6) errors.password = "Mật khẩu tối thiểu 6 ký tự";
    if (confirm !== password) errors.confirm = "Mật khẩu nhập lại không khớp";
    if (phone && (!/^0\d{9}$/.test(phone) || /^0(\d)\1{8}$/.test(phone))) {
        errors.phone = "Số điện thoại gồm 10 số, bắt đầu bằng 0 và không lặp cùng một số";
    }
    return errors;
};

const Register = () => {
    const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const found = validate(form);
        setErrors(found);
        if (Object.keys(found).length > 0) return;

        setSubmitting(true);
        setServerError("");
        try {
            const payload = {
                name: form.name,
                email: form.email,
                phone: form.phone,
                password: form.password,
            };
            await register(payload);
            navigate("/tenant", { replace: true });
        } catch (err) {
            setServerError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto grid max-w-4xl items-stretch gap-6 py-4 lg:grid-cols-2 lg:py-8">
            <section className="hidden flex-col justify-between rounded-3xl bg-pastel-blue p-8 text-ink lg:flex dark:bg-blue-300/25 dark:text-slate-100">
                <div>
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-ink text-cream dark:bg-cream dark:text-ink">
                        <RegisterIcon className="h-6 w-6" />
                    </span>
                    <h2 className="mt-6 text-3xl font-bold leading-tight tracking-tight">
                        Tạo tài khoản người thuê mới.
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed opacity-80">
                        Đăng ký nhanh để theo dõi phòng ở, hợp đồng thuê và hóa đơn hàng tháng của riêng bạn.
                    </p>
                </div>

                <ul className="mt-8 space-y-3 text-sm opacity-90">
                    <li className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ink dark:bg-cream" />
                        <span>Xem thông tin phòng và thời hạn hợp đồng đang hiệu lực</span>
                    </li>
                    <li className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ink dark:bg-cream" />
                        <span>Kiểm tra chi tiết tiền phòng, điện nước đã phát hành</span>
                    </li>
                    <li className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ink dark:bg-cream" />
                        <span>Gửi yêu cầu sửa chữa kèm ảnh trực tiếp để chúng tôi xử lý kịp thời</span>
                    </li>
                </ul>
            </section>

            <section className="flex flex-col justify-center rounded-3xl bg-cream-card p-6 sm:p-8 dark:bg-slate-900">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Đăng ký người thuê</h2>
                <p className="mt-1 mb-6 text-sm opacity-70">Điền thông tin cá nhân để tạo tài khoản.</p>

                <form onSubmit={handleSubmit} noValidate>
                    <InputField label="Họ tên" name="name" autoComplete="name" value={form.name} onChange={handleChange} error={errors.name} />
                    <InputField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
                    <InputField label="Số điện thoại" name="phone" autoComplete="tel" value={form.phone} onChange={handleChange} error={errors.phone} />
                    <InputField label="Mật khẩu" name="password" type="password" autoComplete="new-password" value={form.password} onChange={handleChange} error={errors.password} />
                    <InputField label="Nhập lại mật khẩu" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={handleChange} error={errors.confirm} />
                    {serverError && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{serverError}</p>}
                    <Button type="submit" disabled={submitting} className="w-full">
                        <RegisterIcon className="h-4 w-4" />
                        <span>{submitting ? "Đang đăng ký..." : "Đăng ký"}</span>
                    </Button>
                </form>

                <p className="mt-5 text-center text-sm opacity-75">
                    Đã có tài khoản?{" "}
                    <Link to="/login" className="font-semibold underline underline-offset-4 transition-colors hover:opacity-75">
                        Đăng nhập
                    </Link>
                </p>
            </section>
        </div>
    );
};

export default Register;
