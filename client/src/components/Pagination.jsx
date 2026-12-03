import Button from "./Button";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

const getPages = (page, totalPages) => {
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i);
        else if (pages[pages.length - 1] !== "...") pages.push("...");
    }
    return pages;
};

const Pagination = ({ page, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;

    return (
        <nav aria-label="Phân trang" className="mt-6 flex flex-wrap items-center gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="px-4">
                <ChevronLeftIcon className="h-4 w-4" />
                <span>Trước</span>
            </Button>

            {getPages(page, totalPages).map((p, index) =>
                p === "..." ? (
                    <span key={`dots-${index}`} className="px-2 text-sm opacity-60">...</span>
                ) : (
                    <Button
                        key={p}
                        variant={p === page ? "primary" : "secondary"}
                        aria-current={p === page ? "page" : undefined}
                        onClick={() => onPageChange(p)}
                        className="min-w-10 px-3"
                    >
                        {p}
                    </Button>
                )
            )}

            <Button variant="secondary" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="px-4">
                <span>Sau</span>
                <ChevronRightIcon className="h-4 w-4" />
            </Button>
        </nav>
    );
};

export default Pagination;
