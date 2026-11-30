import { chakra, Menu, Portal } from "@chakra-ui/react"
import { FiCheck, FiEdit2, FiEye, FiMoreHorizontal, FiTrash2, FiX } from "react-icons/fi"
import { useNavigate } from "react-router-dom"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Market } from "@/shared/types/market.types"
import type { MarketAction } from "@/shared/hooks/useMarketActions"
import { canDeleteMarket, isMarketPending } from "../market.utils"

type Props = {
    market: Market
    canManage: boolean
    onAction: (action: MarketAction, market: Market) => void
}

const MarketRowActions = ({ market, canManage, onAction }: Props) => {
    const { t } = useI18n()
    const navigate = useNavigate()
    const editable = canManage && isMarketPending(market)

    const handleSelect = (value: string) => {
        switch (value) {
            case "view":
                navigate(`/markets/${market.id}`)
                break
            case "edit":
                navigate(`/markets/${market.id}/edit`)
                break
            case "approve":
            case "reject":
            case "delete":
                onAction(value, market)
                break
        }
    }

    return (
        <Menu.Root positioning={{ placement: "bottom-end" }} onSelect={details => handleSelect(details.value)}>
            <Menu.Trigger asChild>
                <chakra.button
                    type="button"
                    aria-label={t("markets.actions.menu", { number: market.marketNumber })}
                    display="inline-flex"
                    alignItems="center"
                    justifyContent="center"
                    w="9"
                    h="9"
                    bg="white"
                    color="neutral.600"
                    border="1px solid"
                    borderColor="neutral.200"
                    borderRadius="md"
                    cursor="pointer"
                    _hover={{ bg: "neutral.50", color: "neutral.900" }}
                    _focusVisible={{ outline: "2px solid", outlineColor: "primary.300" }}
                >
                    <FiMoreHorizontal />
                </chakra.button>
            </Menu.Trigger>
            <Portal>
                <Menu.Positioner>
                    <Menu.Content minW="44">
                        <Menu.Item value="view"><FiEye />{t("markets.actions.view")}</Menu.Item>
                        {editable && (
                            <>
                                <Menu.Item value="edit"><FiEdit2 />{t("markets.actions.edit")}</Menu.Item>
                                <Menu.Separator />
                                <Menu.Item value="approve" color="success.700">
                                    <FiCheck />{t("markets.actions.approve")}
                                </Menu.Item>
                                <Menu.Item value="reject" color="error.600">
                                    <FiX />{t("markets.actions.reject")}
                                </Menu.Item>
                            </>
                        )}
                        {canManage && canDeleteMarket(market) && (
                            <Menu.Item value="delete" color="error.600">
                                <FiTrash2 />{t("markets.actions.delete")}
                            </Menu.Item>
                        )}
                    </Menu.Content>
                </Menu.Positioner>
            </Portal>
        </Menu.Root>
    )
}

export default MarketRowActions
