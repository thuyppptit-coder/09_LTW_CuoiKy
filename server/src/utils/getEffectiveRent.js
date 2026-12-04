export const getEffectiveRent = (contract, month) => {
    if (
        contract?.nextRent != null &&
        contract.nextRentFrom &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(month) &&
        month >= contract.nextRentFrom
    ) {
        return contract.nextRent;
    }
    return contract?.rent;
};
