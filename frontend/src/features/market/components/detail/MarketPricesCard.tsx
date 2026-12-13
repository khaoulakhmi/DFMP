import { marketApi } from "@/api/market.api"
import Button from "@/shared/components/atoms/button"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { marketKeys, useMarketLot } from "@/shared/hooks/useMarketQueries"
import type { Market } from "@/shared/types/market.types"
import { Box, Flex, Input, SimpleGrid, Spinner, Table, Text } from "@chakra-ui/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { formatAmount } from "../../market.utils"
import { DetailCard } from "./DetailCard"

type Props = {
    market: Market
    canManage: boolean
}

// Typed prices, keyed by lot line id. Inputs give strings; "" means no price yet.
type Draft = Record<number, string>

const isValidPrice = (value: string) => value.trim() === "" || (!Number.isNaN(Number(value)) && Number(value) >= 0)

const MarketPricesCard = ({ market, canManage }: Props) => {
    const queryClient = useQueryClient()
    const { data: lot, isLoading } = useMarketLot(market.lotId)
    const lines = lot?.items ?? []

    // Prices can only change while the contract isn't signed.
    const editable = canManage && market.status === "PENDING"

    // Starting values come from the market. MarketDetailPage gives this card a key
    // that changes when the saved prices change, so the form restarts from them.
    const [draft, setDraft] = useState<Draft>(() =>
        Object.fromEntries((market.items ?? []).map(item => [item.lotItemId, item.unitPrice])),
    )

    const invalid = Object.values(draft).some(value => !isValidPrice(value))
    const pricedCount = market.items?.length ?? 0

    const saveMutation = useMutation({
        mutationFn: () => marketApi.setItems(market.id, {
            items: Object.entries(draft)
                .filter(([, value]) => value.trim() !== "")
                .map(([lotItemId, value]) => ({ lotItemId: Number(lotItemId), unitPrice: Number(value) })),
        }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: marketKeys.all })
            toaster.create({ title: "Prix enregistrés", type: "success" })
        },
        onError: () => {
            toaster.create({ title: "Erreur", description: "Impossible d'enregistrer les prix.", type: "error" })
        },
    })

    return (
        <DetailCard
            title="Bordereau des prix (BPU)"
            action={(
                <Text fontSize="sm" color="neutral.600">
                    {pricedCount} / {lines.length} lignes chiffrées
                </Text>
            )}
        >
            {isLoading ? (
                <Flex justify="center" py={6}><Spinner /></Flex>
            ) : lines.length === 0 ? (
                <Text fontSize="sm" color="neutral.500">Ce lot n'a encore aucune ligne de produit.</Text>
            ) : (
                <Box overflowX="auto">
                    <Table.Root size="sm">
                        <Table.Header>
                            <Table.Row>
                                <Table.ColumnHeader>Produit</Table.ColumnHeader>
                                <Table.ColumnHeader>Unité</Table.ColumnHeader>
                                <Table.ColumnHeader>Qté min–max</Table.ColumnHeader>
                                <Table.ColumnHeader>Estimation</Table.ColumnHeader>
                                <Table.ColumnHeader>Prix unitaire HT</Table.ColumnHeader>
                            </Table.Row>
                        </Table.Header>
                        <Table.Body>
                            {lines.map(line => {
                                const value = draft[line.id] ?? ""
                                return (
                                    <Table.Row key={line.id}>
                                        <Table.Cell fontWeight="medium">{line.product.name}</Table.Cell>
                                        <Table.Cell>{line.product.unit}</Table.Cell>
                                        <Table.Cell>{line.quantityMin}–{line.quantityMax}</Table.Cell>
                                        <Table.Cell>{line.evaluationPrice === null ? "—" : formatAmount(line.evaluationPrice)}</Table.Cell>
                                        <Table.Cell>
                                            {editable ? (
                                                <Input
                                                    size="sm"
                                                    type="number"
                                                    min={0}
                                                    step="0.01"
                                                    w="32"
                                                    value={value}
                                                    borderColor={isValidPrice(value) ? undefined : "error.500"}
                                                    onChange={event => setDraft(previous => ({ ...previous, [line.id]: event.target.value }))}
                                                />
                                            ) : (
                                                <Text>{value === "" ? "—" : formatAmount(value)}</Text>
                                            )}
                                        </Table.Cell>
                                    </Table.Row>
                                )
                            })}
                        </Table.Body>
                    </Table.Root>
                </Box>
            )}

            {editable && lines.length > 0 && (
                <Flex justify="flex-end" mt={4}>
                    <Box w="40">
                        <Button type="button" disabled={invalid || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                            {saveMutation.isPending ? "Enregistrement..." : "Enregistrer"}
                        </Button>
                    </Box>
                </Flex>
            )}

            {market.amounts && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2} mt={4} pt={4} borderTop="1px solid" borderColor="neutral.200">
                    <Text fontSize="sm">Montant min HT : <b>{formatAmount(market.amounts.minHT)}</b></Text>
                    <Text fontSize="sm">Montant max HT : <b>{formatAmount(market.amounts.maxHT)}</b></Text>
                    <Text fontSize="sm">Montant min TTC : <b>{formatAmount(market.amounts.minTTC)}</b></Text>
                    <Text fontSize="sm">Montant max TTC : <b>{formatAmount(market.amounts.maxTTC)}</b></Text>
                </SimpleGrid>
            )}
        </DetailCard>
    )
}

export default MarketPricesCard