const parseIsoDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }
    return date;
};

const addMonths = (date, months) => {
    const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(date.getUTCDate(), lastDay));
    return target;
};

export const validateContractDates = (startValue, endValue) => {
    const errors = {};
    const start = parseIsoDate(startValue);
    const end = parseIsoDate(endValue);
    if (!start) errors.startDate = "Nhập ngày bắt đầu hợp lệ (dd/mm/yyyy)";
    if (!end) errors.endDate = "Nhập ngày hết hạn hợp lệ (dd/mm/yyyy)";
    if (!start || !end) return errors;
    if (end <= start) {
        errors.endDate = "Ngày hết hạn phải sau ngày bắt đầu";
        return errors;
    }

    const today = new Date();
    const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    if (start < todayUtc) {
        errors.startDate = "Ngày bắt đầu hợp đồng không được trong quá khứ";
    } else if (start > addMonths(todayUtc, 12)) {
        errors.startDate = "Ngày bắt đầu không được cách hôm nay quá 1 năm";
    }
    if (end < addMonths(start, 1)) {
        errors.endDate = "Thời hạn hợp đồng tối thiểu là 1 tháng";
    } else if (end > addMonths(start, 60)) {
        errors.endDate = "Thời hạn hợp đồng tối đa là 5 năm";
    }
    return errors;
};

export const contractDatesOverlap = (start, end, otherStart, otherEnd) =>
    start <= otherEnd && end >= otherStart;
