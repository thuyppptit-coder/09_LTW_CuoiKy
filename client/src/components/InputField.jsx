import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "./Icons";

const InputField = ({ label, name, type = "text", error, className = "", ...rest }) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    const resolvedType = isPassword && showPassword ? "text" : type;

    return (
        <div className="mb-4">
            <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                {label}
            </label>
            <div className="relative">
                <input
                    id={name}
                    name={name}
                    type={resolvedType}
                    className={`min-h-10 w-full rounded-xl border bg-white/70 px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-ink/40 focus:outline-none focus:ring-2 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                        isPassword ? "pr-11" : ""
                    } ${
                        error
                            ? "border-rose-500 focus:ring-rose-500/20"
                            : "border-black/10 focus:ring-ink/20 dark:border-white/10 dark:focus:ring-white/20"
                    } ${className}`}
                    {...rest}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        aria-pressed={showPassword}
                        title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        className="absolute inset-y-0 right-0 flex cursor-pointer items-center justify-center rounded-r-xl px-3 text-ink/50 transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 dark:text-slate-400 dark:hover:text-slate-100 dark:focus-visible:ring-white/20"
                    >
                        {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                )}
            </div>
            {error && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
    );
};

export default InputField;
