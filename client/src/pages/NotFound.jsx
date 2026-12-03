import { Link } from "react-router-dom";
import { HomeIcon } from "../components/Icons";

const NotFound = () => (
    <div className="mx-auto my-10 max-w-md rounded-3xl bg-cream-card p-8 text-center dark:bg-slate-900">
        <span className="inline-flex rounded-full bg-pastel-pink px-4 py-1 text-sm font-semibold text-ink dark:bg-pink-300/70">
            Lỗi điều hướng
        </span>
        <h2 className="mt-4 text-5xl font-bold tracking-tight">404</h2>
        <p className="mt-2 text-sm opacity-75">Không tìm thấy trang bạn cần.</p>
        <Link
            to="/"
            className="mt-6 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2 text-sm font-medium text-white transition-colors hover:opacity-85 dark:bg-cream dark:text-ink"
        >
            <HomeIcon className="h-4 w-4" />
            <span>Về trang chủ</span>
        </Link>
    </div>
);

export default NotFound;
