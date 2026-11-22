import type { ReactNode } from "react"
import { Box, Flex, Text } from "@chakra-ui/react"
import { FiCheck, FiClock, FiMinus, FiX } from "react-icons/fi"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Market } from "@/shared/types/market.types"
import { formatMarketDate } from "../../market.utils"
import { DetailCard } from "./DetailCard"

// done: recorded · current: next expected step · upcoming: later step
// missing: never recorded on a decided market · rejected: market rejected
type StepState = "done" | "current" | "upcoming" | "missing" | "rejected"

type Step = {
    key: string
    title: string
    detail: string
    state: StepState
}

const stateStyles: Record<StepState, { bg: string; color: string; border: string; icon: ReactNode }> = {
    done: { bg: "primary.700", color: "white", border: "primary.700", icon: <FiCheck /> },
    current: { bg: "warning.50", color: "warning.700", border: "warning.400", icon: <FiClock /> },
    upcoming: { bg: "white", color: "neutral.400", border: "neutral.300", icon: null },
    missing: { bg: "neutral.100", color: "neutral.500", border: "neutral.300", icon: <FiMinus /> },
    rejected: { bg: "error.500", color: "white", border: "error.500", icon: <FiX /> },
}

const joinParts = (...parts: Array<string | null | undefined>) => parts.filter(Boolean).join(" · ")

const useTimelineSteps = (market: Market): Step[] => {
    const { t } = useI18n()
    const pending = market.status === "PENDING"

    // `body` is the issuing body shown under a visa (e.g. "Commission des marchés").
    const visaSteps = [
        {
            key: "deposit",
            title: t("markets.timeline.deposit"),
            body: null,
            date: market.depositDate,
            done: Boolean(market.depositDate),
        },
        {
            key: "cm",
            title: market.visaNumberCM
                ? t("markets.timeline.visaCMNumber", { number: market.visaNumberCM })
                : t("markets.timeline.visaCM"),
            body: t("markets.timeline.cmBody"),
            date: market.visaDateCM,
            done: Boolean(market.visaNumberCM || market.visaDateCM),
        },
        {
            key: "cf",
            title: market.visaNumberCF
                ? t("markets.timeline.visaCFNumber", { number: market.visaNumberCF })
                : t("markets.timeline.visaCF"),
            body: t("markets.timeline.cfBody"),
            date: market.visaDateCF,
            done: Boolean(market.visaNumberCF || market.visaDateCF),
        },
    ]

    const firstOpen = visaSteps.findIndex(step => !step.done)

    const openLabels = {
        current: t("markets.timeline.awaiting"),
        upcoming: t("markets.timeline.upcoming"),
        missing: t("markets.timeline.notRecorded"),
    }

    const steps: Step[] = visaSteps.map((step, index) => {
        if (step.done) {
            const date = step.date ? formatMarketDate(step.date) : null
            return { key: step.key, title: step.title, detail: joinParts(step.body, date), state: "done" }
        }

        const state = !pending ? "missing" : index === firstOpen ? "current" : "upcoming"
        return { key: step.key, title: step.title, detail: joinParts(step.body, openLabels[state]), state }
    })

    const decision: Step = market.status === "APPROVED"
        ? { key: "decision", title: t("markets.timeline.decision"), detail: t("markets.status.APPROVED"), state: "done" }
        : market.status === "REJECTED"
            ? { key: "decision", title: t("markets.timeline.decision"), detail: t("markets.status.REJECTED"), state: "rejected" }
            : {
                key: "decision",
                title: t("markets.timeline.decision"),
                detail: firstOpen === -1 ? t("markets.timeline.awaitingDecision") : t("markets.timeline.upcoming"),
                state: firstOpen === -1 ? "current" : "upcoming",
            }

    return [...steps, decision]
}

type Props = {
    market: Market
}

const MarketVisasTimeline = ({ market }: Props) => {
    const { t } = useI18n()
    const steps = useTimelineSteps(market)

    return (
        <DetailCard title={t("markets.detail.visas")}>
            <Box as="ol" listStyleType="none" m={0} p={0}>
                {steps.map((step, index) => {
                    const style = stateStyles[step.state]
                    const isLast = index === steps.length - 1
                    const nextDone = steps[index + 1]?.state === "done"

                    return (
                        <Flex as="li" key={step.key} gap={3} position="relative" pb={isLast ? 0 : 4}>
                            {!isLast && (
                                <Box
                                    position="absolute"
                                    insetStart="15px"
                                    top="8"
                                    bottom="0"
                                    w="2px"
                                    bg={step.state === "done" && nextDone ? "primary.300" : "neutral.200"}
                                    aria-hidden
                                />
                            )}
                            <Flex
                                w="8" h="8" flexShrink={0} align="center" justify="center"
                                borderRadius="full" border="2px solid"
                                bg={style.bg} color={style.color} borderColor={style.border}
                                fontSize="sm" zIndex={1}
                                aria-hidden
                            >
                                {style.icon}
                            </Flex>
                            <Box minW={0} pt={0.5}>
                                <Text
                                    fontSize="sm"
                                    fontWeight="semibold"
                                    color={step.state === "upcoming" ? "neutral.500" : "neutral.900"}
                                >
                                    {step.title}
                                </Text>
                                <Text
                                    fontSize="xs"
                                    color={step.state === "current"
                                        ? "warning.700"
                                        : step.state === "rejected" ? "error.600" : "neutral.500"}
                                >
                                    {step.detail}
                                </Text>
                            </Box>
                        </Flex>
                    )
                })}
            </Box>
        </DetailCard>
    )
}

export default MarketVisasTimeline
