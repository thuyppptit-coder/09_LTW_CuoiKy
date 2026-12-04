import { useState } from "react";
import { imageUrl } from "../utils/imageUrl";

const GalleryTile = ({ source, alt }) => {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return (
            <div className="flex h-36 w-full items-center justify-center rounded-xl border border-dashed border-black/15 bg-cream/60 px-3 text-center text-xs opacity-65 sm:h-44 dark:border-white/15 dark:bg-slate-800/60">
                Không tải được ảnh
            </div>
        );
    }

    return (
        <a
            href={imageUrl(source)}
            target="_blank"
            rel="noreferrer"
            className="block overflow-hidden rounded-xl border border-black/5 transition-opacity hover:opacity-90 dark:border-white/10"
        >
            <img
                src={imageUrl(source, 600)}
                alt={alt}
                loading="lazy"
                decoding="async"
                onError={() => setFailed(true)}
                className="h-36 w-full object-cover sm:h-44"
            />
        </a>
    );
};

const ImageGallery = ({ images = [], alt = "Ảnh nhà trọ", className = "", showEmpty = false }) => {
    const availableImages = images.filter(Boolean);

    if (availableImages.length === 0) {
        if (!showEmpty) return null;
        return (
            <div className={`flex h-36 items-center justify-center rounded-xl border border-dashed border-black/15 bg-cream/50 text-xs opacity-65 sm:h-44 dark:border-white/15 dark:bg-slate-800/50 ${className}`}>
                Chưa có ảnh được tải lên
            </div>
        );
    }

    return (
        <div className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 ${className}`}>
            {availableImages.map((source, index) => (
                <GalleryTile key={`${source}-${index}`} source={source} alt={`${alt} ${index + 1}`} />
            ))}
        </div>
    );
};

export default ImageGallery;
