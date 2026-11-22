import { Box, Text } from "@chakra-ui/react"
import { useI18n } from "@/shared/i18n/useI18n"
import type { MarketRenewal } from "@/shared/types/market.types"
import { formatDuration, formatMarketDate } from "../../market.utils"
import { DetailCard } from "./DetailCard"

type Props = {
    renewals: MarketRenewal[]
}

const cell = { padding: "10px 12px", fontSize: "14px", whiteSpace: "nowrap" as const }
const head = { ...cell, fontSize: "11px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase" as const, textAlign: "left" as const }

// Renewal history (newest first), as stored by the backend.
const MarketRenewalHistory = ({ renewals }: Props) => {
    const { t } = useI18n()

    return (
        <DetailCard title={t("markets.history.title")}>
            <Text fontSize="sm" color="neutral.500" mt={-3} mb={3}>
                {t("markets.history.count", { count: renewals.length })}
            </Text>
            <Box overflowX="auto" border="1px solid" borderColor="neutral.200" borderRadius="lg">
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "640px" }}>
                    <thead style={{ background: "#f9fafb" }}>
                        <tr>
                            <th style={head}>{t("markets.history.recordedOn")}</th>
                            <th style={head}>{t("markets.history.previousEnd")}</th>
                            <th style={head}>{t("markets.history.newEnd")}</th>
                            <th style={head}>{t("markets.renew.extension")}</th>
                            <th style={head}>{t("markets.renew.reference")}</th>
                            <th style={head}>{t("markets.renew.decisionDate")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {renewals.map(renewal => (
                            <tr key={renewal.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                                <td style={cell}>{formatMarketDate(renewal.createdAt)}</td>
                                <td style={cell}>{formatMarketDate(renewal.previousEndDate)}</td>
                                <td style={{ ...cell, fontWeight: 600 }}>{formatMarketDate(renewal.newEndDate)}</td>
                                <td style={cell}>
                                    {renewal.extensionMonths !== null
                                        ? t("markets.duration.months", { count: renewal.extensionMonths })
                                        : formatDuration(t, renewal.previousEndDate, renewal.newEndDate)}
                                </td>
                                <td style={cell}>{renewal.reference ?? "—"}</td>
                                <td style={cell}>{formatMarketDate(renewal.decisionDate)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Box>
        </DetailCard>
    )
}

export default MarketRenewalHistory
