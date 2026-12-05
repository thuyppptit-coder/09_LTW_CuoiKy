import { useCallback, useRef, useState } from "react";
import Modal from "../components/Modal";
import Button from "../components/Button";

// Thay window.confirm bằng Modal cùng giao diện với app (có dark mode, bấm Esc để đóng).
// Dùng:  const { confirm, confirmDialog } = useConfirm();
//        if (!(await confirm({ message: "Xóa phòng A101?" }))) return;
//        ... và render {confirmDialog} một lần trong JSX.
const useConfirm = () => {
    const [options, setOptions] = useState(null);
    const resolveRef = useRef(null);

    const confirm = useCallback(
        (opts) =>
            new Promise((resolve) => {
                resolveRef.current = resolve;
                setOptions(typeof opts === "string" ? { message: opts } : opts);
            }),
        []
    );

    const close = (result) => {
        resolveRef.current?.(result);
        resolveRef.current = null;
        setOptions(null);
    };

    const confirmDialog = (
        <Modal open={!!options} title={options?.title ?? "Xác nhận"} onClose={() => close(false)}>
            <p className="mb-5 text-sm leading-relaxed">{options?.message}</p>
            <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => close(false)}>Hủy</Button>
                <Button variant="danger" onClick={() => close(true)}>
                    {options?.confirmLabel ?? "Xóa"}
                </Button>
            </div>
        </Modal>
    );

    return { confirm, confirmDialog };
};

export default useConfirm;
