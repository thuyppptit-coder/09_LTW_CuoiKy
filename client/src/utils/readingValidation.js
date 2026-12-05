const toNumber = (value) =>
    value === "" || value === undefined || value === null ? null : Number(value);

const checkOld = (value, label) => {
    if (value === null) return `Thiếu chỉ số ${label} cũ`;
    if (!Number.isFinite(value) || value < 0) return "Phải là số không âm";
    return "";
};

const checkField = (value, oldValue, label) => {
    if (value === null) return `Thiếu chỉ số ${label} mới`;
    if (!Number.isFinite(value) || value < 0) return "Phải là số không âm";
    if (oldValue !== null && Number.isFinite(oldValue) && value < oldValue) {
        return `Nhỏ hơn chỉ số cũ (${oldValue})`;
    }
    return "";
};

export const validateRow = ({ electricOld, waterOld, electricNew, waterNew }) => {
    const eNew = toNumber(electricNew);
    const wNew = toNumber(waterNew);

    if (eNew === null && wNew === null) return { empty: true, errors: {} };

    const eOld = toNumber(electricOld);
    const wOld = toNumber(waterOld);

    const errors = {};
    const electricOldError = checkOld(eOld, "điện");
    const waterOldError = checkOld(wOld, "nước");
    if (electricOldError) errors.electricOld = electricOldError;
    if (waterOldError) errors.waterOld = waterOldError;

    const electricError = checkField(eNew, eOld, "điện");
    const waterError = checkField(wNew, wOld, "nước");
    if (electricError) errors.electricNew = electricError;
    if (waterError) errors.waterNew = waterError;

    return { empty: false, errors };
};