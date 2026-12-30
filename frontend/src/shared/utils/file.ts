// "1.4 Mo", "820 Ko"
export const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} o`
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

// Makes the browser save a Blob under a name.
export const saveBlob = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = fileName
    link.click()
    URL.revokeObjectURL(url)
}

// Opens a Blob (PDF, image) in a new tab.
export const openBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob)
    window.open(url, "_blank", "noopener")
    // Give the new tab time to load it, then free the memory.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
}