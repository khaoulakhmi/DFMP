export type CsvColumn<T> = {
    label: string
    value: (row: T) => string | number | null | undefined
}

const escapeCsvValue = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value)
    return `"${text.replace(/"/g, '""')}"`
}

export const toCsv = <T,>(rows: T[], columns: CsvColumn<T>[]) => {
    const header = columns.map(column => escapeCsvValue(column.label)).join(",")
    const body = rows.map(row => columns.map(column => escapeCsvValue(column.value(row))).join(","))
    return [header, ...body].join("\r\n")
}

// The BOM makes Excel read accented characters as UTF-8.
export const downloadCsv = (filename: string, csv: string) => {
    const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")

    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
}
