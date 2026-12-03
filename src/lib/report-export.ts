import { toast } from "sonner";
export async function exportExcel(rows: Record<string, unknown>[], name: string) {
  try {
    const { Workbook } = await import("exceljs");
    const workbook = new Workbook();
    workbook.creator = "BiasharaPro";
    const sheet = workbook.addWorksheet("Report");
    const keys = Object.keys(rows[0] ?? {});
    sheet.addRow(keys);
    for (const row of rows)
      sheet.addRow(
        keys.map((key) => {
          const value = row[key];
          return typeof value === "number" || typeof value === "boolean"
            ? value
            : String(value ?? "");
        }),
      );
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach((column) => {
      column.width = 24;
    });
    const buffer = await workbook.xlsx.writeBuffer();
    const bytes = new Uint8Array(buffer);
    const url = URL.createObjectURL(
      new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name + ".xlsx";
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    toast.error("Excel export could not be created. Please try again.");
  }
}
