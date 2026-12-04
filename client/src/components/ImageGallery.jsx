import heroImage from "../assets/hero.jpg";
import { imageUrl } from "../utils/imageUrl";

const ImageGallery = ({ images = [], alt = "Ảnh nhà trọ", className = "" }) => {
    const availableImages = images.filter(Boolean);
    const sources = availableImages.length > 0 ? availableImages : [heroImage];

    return (
        <div className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${className}`}>
            {sources.map((source, index) => (
                <img
                    key={`${source}-${index}`}
                    src={source === heroImage ? heroImage : imageUrl(source, 600)}
                    alt={`${alt} ${index + 1}`}
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = heroImage;
                    }}
                    className="h-36 w-full rounded-2xl object-cover sm:h-44"
                />
            ))}
        </div>
    );
};

export default ImageGallery;
