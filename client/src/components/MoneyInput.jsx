const formatDigits = (value) => {
    if (!value) return "";
    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString("vi-VN") : "";
};

const MoneyInput = ({ value, onChange, className = "", ...props }) => (
    <input
        {...props}
        type="text"
        inputMode="numeric"
        value={formatDigits(value)}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        className={className}
    />
);

export default MoneyInput;
