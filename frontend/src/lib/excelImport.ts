import * as XLSX from 'xlsx'

export type ExcelRow = Record<string, unknown>

export function downloadTemplate(rows: ExcelRow[], fileName: string, sheetName = 'Template') {
  downloadWorkbook([{ name: sheetName, rows }], fileName)
}

export function downloadWorkbook(sheets: Array<{ name: string; rows: ExcelRow[] }>, fileName: string) {
  const workbook = XLSX.utils.book_new()
  if (!sheets.length) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([{}]), 'Template')
    XLSX.writeFile(workbook, `${fileName}.xlsx`)
    return
  }
  for (const sheet of sheets) {
    const safeName = String(sheet.name || 'Sheet').slice(0, 31)
    const sheetRows = Array.isArray(sheet.rows) && sheet.rows.length > 0 ? sheet.rows : [{}]
    const ws = XLSX.utils.json_to_sheet(sheetRows)
    XLSX.utils.book_append_sheet(workbook, ws, safeName)
  }
  XLSX.writeFile(workbook, `${fileName}.xlsx`)
}

export async function readExcelRows(file: File): Promise<ExcelRow[]> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
  const sheetName = workbook.SheetNames[0]
  if (!sheetName) return []
  const sheet = workbook.Sheets[sheetName]
  return XLSX.utils.sheet_to_json<ExcelRow>(sheet, { defval: '' })
}

export function cellString(row: ExcelRow, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const value = row[key]
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value).trim()
  }
  return fallback
}

export function cellNumber(row: ExcelRow, keys: string[], fallback = 0): number {
  const raw = cellString(row, keys, '')
  if (!raw) return fallback
  const normalized = raw.replace(/\./g, '').replace(',', '.')
  const value = Number(normalized)
  return Number.isFinite(value) ? value : fallback
}

export function cellDateTime(row: ExcelRow, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const value = row[key]
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}T00:00:00`
    }
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      const text = String(value).trim()
      if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return `${text}T00:00:00`
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) return `${text}:00`
      return text
    }
  }
  return fallback
}

export function cellIds(row: ExcelRow, keys: string[]): number[] {
  const raw = cellString(row, keys, '')
  if (!raw) return []
  return raw
    .split(/[;,]/)
    .map((part) => Number(part.trim()))
    .filter((value) => Number.isFinite(value) && value > 0)
}
