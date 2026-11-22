import axios from "axios"

// Body the backend error middleware sends for every failed request.
export type ApiErrorBody = {
    error?: string
    message?: string
    code?: string
    requestId?: string
    errors?: Array<{ field: string; message: string }>
}

const getBody = (error: unknown): ApiErrorBody | undefined => {
    if (!axios.isAxiosError<ApiErrorBody>(error)) return undefined
    const data = error.response?.data
    return typeof data === "object" && data !== null ? data : undefined
}

export const isNotFoundError = (error: unknown) =>
    axios.isAxiosError(error) && error.response?.status === 404

// Machine-readable code such as "MARKET_NOT_EDITABLE", when the API sent one.
export const getApiErrorCode = (error: unknown): string | undefined => getBody(error)?.code

// Field-level validation issues returned with VALIDATION_FAILED.
export const getApiFieldErrors = (error: unknown) => getBody(error)?.errors ?? []
