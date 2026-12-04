import { imageUrl } from "../utils/imageUrl";
import heroImage from "../assets/hero.png";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const ImageUploader = ({
    existingImages = [],
    files = [],
    onChange,
    onError,
    label = "Ảnh (tối đa 3 ảnh, 2MB/ảnh)",
}) => {
    const handleChange = (event) => {
        const selected = Array.from(event.target.files || []);
        event.target.value = "";
        const nextFiles = [...files, ...selected];

        if (existingImages.length + nextFiles.length > 3) {
            onError("Chỉ được tải tối đa 3 ảnh");
            return;
        }
        if (selected.some((file) => !ALLOWED_TYPES.includes(file.type))) {
            onError("Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP");
            return;
        }
        if (selected.some((file) => file.size > MAX_FILE_SIZE)) {
            onError("Mỗi ảnh tối đa 2MB");
            return;
        }
        onError("");
        onChange(nextFiles);
    };

    return (
        <div className="mb-4">
            <label className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                {label}
            </label>
            {existingImages.length > 0 && (
                <div className="mb-2 grid grid-cols-3 gap-2">
                    {existingImages.map((source, index) => (
                        <img
                            key={`${source}-${index}`}
                            src={imageUrl(source)}
                            alt={`Ảnh hiện có ${index + 1}`}
                            onError={(event) => {
                                event.currentTarget.onerror = null;
                                event.currentTarget.src = heroImage;
                            }}
                            className="h-20 w-full rounded-xl object-cover"
                        />
                    ))}
                </div>
            )}
            <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleChange}
                className="block min-h-10 w-full rounded-xl border border-black/10 bg-white/70 px-3 py-2 text-sm text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-cream file:px-3 file:py-1 file:text-sm dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:file:bg-slate-800"
            />
            {files.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs opacity-70">
                    {files.map((file, index) => (
                        <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between gap-2">
                            <span className="truncate">{file.name}</span>
                            <button
                                type="button"
                                onClick={() => onChange(files.filter((_, fileIndex) => fileIndex !== index))}
                                className="shrink-0 text-rose-700 hover:underline dark:text-rose-300"
                            >
                                Bỏ ảnh
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default ImageUploader;
