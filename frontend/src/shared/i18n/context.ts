import { createContext } from "react"
import type { Language, TranslationKey } from "./translations"


type TranslateParams = Record<string, string | number>

export type I18nContextValue = {
    language: Language
    setLanguage: (language: Language) => void
    t: (key: TranslationKey, params?: TranslateParams) => string
}
export const I18nContext = createContext<I18nContextValue | null>(null)