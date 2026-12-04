import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import InputField from "../components/InputField";
import Button from "../components/Button";
import { BuildingIcon, LoginIcon } from "../components/Icons";

const validate = ({ email, password }) => {
    const errors = {};
    if (!email.trim()) errors.email = "Vui lòng nhập email";
    else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Email không hợp lệ";
    if (!password) errors.password = "Vui lòng nhập mật khẩu";
    return errors;
};

const Login = () => {
    const [form, setForm] = useState({ email: "", password: "" });
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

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
            const user = await login(form.email, form.password);
            const fallback = user.role === "owner" ? "/owner" : "/tenant";
            navigate(location.state?.from?.pathname || fallback, { replace: true });
        } catch (err) {
            setServerError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto grid max-w-4xl items-stretch gap-6 py-4 lg:grid-cols-2 lg:py-10">
            <section className="hidden flex-col justify-between rounded-3xl bg-ink p-8 text-white lg:flex dark:border dark:border-white/10">
                <div>
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-pastel-yellow text-ink">
                        <BuildingIcon className="h-6 w-6" />
                    </span>
                    <h2 className="mt-6 text-3xl font-bold leading-tight tracking-tight">
                        Quản lý nhà trọ gọn gàng và minh bạch mỗi tháng.
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-white/70">
                        Cổng quản lý và tra cứu dành riêng cho hệ thống nhà trọ của chúng tôi — theo dõi phòng ở, hợp đồng, hóa đơn điện nước và yêu cầu sửa chữa tập trung tại một nơi.
                    </p>
                </div>

                <ul className="mt-8 space-y-3 text-sm text-white/85">
                    <li className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-pastel-pink" />
                        <span>Theo dõi tình trạng phòng và hợp đồng hiệu lực</span>
                    </li>
                    <li className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-pastel-blue" />
                        <span>Tra cứu hóa đơn điện nước chi tiết theo từng tháng</span>
                    </li>
                    <li className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-pastel-green" />
                        <span>Gửi và cập nhật tiến độ yêu cầu sửa chữa kèm ảnh</span>
                    </li>
                </ul>
            </section>

            <section className="flex flex-col justify-center rounded-3xl bg-cream-card p-6 sm:p-8 dark:bg-slate-900">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Đăng nhập</h2>
                <p className="mt-1 mb-6 text-sm opacity-70">Nhập email và mật khẩu để tiếp tục.</p>

                <form onSubmit={handleSubmit} noValidate>
                    <InputField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
                    <InputField label="Mật khẩu" name="password" type="password" autoComplete="current-password" value={form.password} onChange={handleChange} error={errors.password} />
                    {serverError && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{serverError}</p>}
                    <Button type="submit" disabled={submitting} className="w-full">
                        <LoginIcon className="h-4 w-4" />
                        <span>{submitting ? "Đang đăng nhập..." : "Đăng nhập"}</span>
                    </Button>
                </form>

                <p className="mt-5 text-center text-sm opacity-75">
                    Chưa có tài khoản?{" "}
                    <Link to="/register" className="font-semibold underline underline-offset-4 transition-colors hover:opacity-75">
                        Đăng ký
                    </Link>
                </p>
            </section>
        </div>
    );
};

export default Login;
