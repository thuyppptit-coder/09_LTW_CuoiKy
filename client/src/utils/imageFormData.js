export const createImageFormData = (values, files = []) => {
    const body = new FormData();
    Object.entries(values).forEach(([key, value]) => {
        if (value !== undefined && value !== null) body.append(key, String(value));
    });
    files.forEach((file) => body.append("images", file));
    return body;
};
