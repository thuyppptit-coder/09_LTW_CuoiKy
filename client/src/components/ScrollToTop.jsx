import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowUp } from "lucide-react";
import { scrollPageToTop } from "../utils/scroll";

// Tự động cuộn về đầu trang mỗi khi đổi route + hiện nút "Lên đầu trang" khi cuộn sâu > 400px
export default function ScrollToTop() {
    const { pathname } = useLocation();
    const [showBackToTop, setShowBackToTop] = useState(false);

    // Đổi trang -> cuộn ngay lên vị trí 0
    useEffect(() => {
        scrollPageToTop(false);
    }, [pathname]);

    // Theo dõi vị trí cuộn để bật/tắt nút nổi
    useEffect(() => {
        const handleScroll = () => setShowBackToTop(window.scrollY > 400);
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    if (!showBackToTop) return null;

    return (
        <button
            type="button"
            onClick={() => scrollPageToTop(true)}
            aria-label="Lên đầu trang"
            title="Lên đầu trang"
            className="fixed right-5 bottom-5 z-40 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-brand text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:bg-emerald-500 dark:text-ink dark:focus-visible:ring-emerald-400"
        >
            <ArrowUp className="h-5 w-5" />
        </button>
    );
}
