const base = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
};

export const HomeIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        <path d="M9.5 21v-6h5v6" />
    </svg>
);

export const DashboardIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
);

export const BuildingIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
        <path d="M16 10h4a1 1 0 0 1 1 1v10" />
        <path d="M2 21h20" />
        <path d="M8 7h2M12 7h2M8 11h2M12 11h2M8 15h2M12 15h2" />
    </svg>
);

export const RoomIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" />
        <path d="M3 21h18" />
        <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
);

export const ContractIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6M9 17h4" />
    </svg>
);

export const GaugeIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M12 14l4-4" />
        <path d="M4.6 18a9 9 0 1 1 14.8 0" />
        <circle cx="12" cy="14" r="1.5" />
    </svg>
);

export const InvoiceIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
);

export const RepairIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.8 5.8a1.5 1.5 0 0 0 2.1 2.1l5.8-5.8a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.1-2.1 2.3-2.3Z" />
    </svg>
);

export const ContactIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1Z" />
        <path d="M8 10h8M8 13h5" />
    </svg>
);

export const LoginIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
        <path d="M10 17l5-5-5-5" />
        <path d="M15 12H3" />
    </svg>
);

export const RegisterIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M3 20a6 6 0 0 1 12 0" />
        <path d="M19 8v6M16 11h6" />
    </svg>
);

export const SunIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
);

export const MoonIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
);

export const LogoutIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="M16 17l5-5-5-5" />
        <path d="M21 12H9" />
    </svg>
);

export const MenuIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
);

export const CloseIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M6 6l12 12M18 6 6 18" />
    </svg>
);

export const ChevronLeftIcon = ({ className = "h-4 w-4" }) => (
    <svg {...base} className={className}>
        <path d="m15 18-6-6 6-6" />
    </svg>
);

export const ChevronRightIcon = ({ className = "h-4 w-4" }) => (
    <svg {...base} className={className}>
        <path d="m9 18 6-6-6-6" />
    </svg>
);

export const EmptyIcon = ({ className = "h-8 w-8" }) => (
    <svg {...base} className={className}>
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="M3 13h5l2 2h4l2-2h5" />
    </svg>
);

export const WalletIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
        <path d="M16 12h5" />
        <circle cx="16" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
);

export const AlertIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4" />
        <circle cx="12" cy="16" r="1" fill="currentColor" stroke="none" />
    </svg>
);

export const EyeIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

export const EyeOffIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <path d="M2 2l20 20" />
    </svg>
);

export const UserIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20a8 8 0 0 1 16 0" />
    </svg>
);

export const BellIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
);

export const LockIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
);

export const TrashIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M3 6h18" />
        <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
        <path d="M10 11v6M14 11v6" />
    </svg>
);

export const CalendarIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
);

export const PhoneIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
);

export const MapPinIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
    </svg>
);

export const CheckIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
);

export const ArrowRightIcon = ({ className = "h-4 w-4" }) => (
    <svg {...base} className={className}>
        <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
);

export const ClockIcon = ({ className = "h-5 w-5" }) => (
    <svg {...base} className={className}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
    </svg>
);
