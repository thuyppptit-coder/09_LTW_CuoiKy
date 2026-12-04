// Cuộn về đầu trang, tự tôn trọng cài đặt giảm chuyển động (prefers-reduced-motion)
export const scrollPageToTop = (smooth = true) => {
    const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    window.scrollTo({
        top: 0,
        left: 0,
        behavior: smooth && !prefersReduced ? "smooth" : "instant",
    });
};
