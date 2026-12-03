export const convertToCSV = (data, columns) => {
    if (!Array.isArray(data) || data.length === 0) {
        return "";
    }

    const headers = columns.map((column) => column.header);

    const csvRows = data.map((row) => {
        return columns.map((column) => {
            const value = row[column.key] ?? "";

            const escapedValue = String(value)
                .replace(/"/g, '""');

            return `"${escapedValue}"`;
        }).join(",");
    });

    return [
        headers.map((header) => `"${String(header).replace(/"/g, '""')}"`).join(","),
        ...csvRows
    ].join("\n");
};