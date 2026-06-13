import * as XLSX from 'xlsx'

/**
 * Xuất dữ liệu ra file Excel
 * @param data Mảng các đối tượng dữ liệu
 * @param fileName Tên file (không cần .xlsx)
 * @param sheetName Tên sheet
 */
export function exportToExcel(data: any[], fileName: string, sheetName: string = 'Sheet1') {
  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
  XLSX.writeFile(workbook, `${fileName}.xlsx`)
}

