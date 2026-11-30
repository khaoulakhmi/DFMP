import { Box, HStack, Text, Flex } from "@chakra-ui/react"
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation"
// import Typography from "@/shared/components/atoms/typography"
import LotList from "./components/LotList"
import { FiPlus } from "react-icons/fi"
import Button from "@/shared/components/atoms/button"
import { useState } from "react"
import CreateLotModal from "./components/createLotModal"
import { useI18n } from "@/shared/i18n/useI18n"
import { useCanManageProcurement } from "@/shared/hooks/usePermissions"

const Lot = () => {
    const { t } = useI18n()
    const canManage = useCanManageProcurement()

    const [createLotOpen, SetCreateLotOpen] = useState(false)
    return (
        <Box p={{ base: 4, md: 6 }}>
            <BreadcrumbNavigation
                mb={4}
                items={[
                    { label: t("dashboard"), href: "/" },
                    { label: t("lots"), isCurrentPage: true },
                ]}
            />

            <Flex
                justify="space-between"
                align={{ base: "stretch", sm: "center" }}
                direction={{ base: "column", sm: "row" }}
                gap={3}
            >
                <Box>
                    <Text fontSize="lg" fontWeight="semibold" color="neutral.900">{t("lots.title")}</Text>
                    <Text fontSize="sm" color="neutral.500">{t("lots.description")}</Text>
                </Box>
                {canManage && (
                    <Box w={{ base: "full", sm: "44" }}>
                        <Button onClick={() => SetCreateLotOpen(true)} w="full" colorScheme="blue">
                            <HStack justify="center" gap={2}><FiPlus /><Text>{t("lots.add")}</Text></HStack>
                        </Button>
                    </Box>
                )}
            </Flex>
            <Box mt={5}>
                <LotList />
            </Box>
            <CreateLotModal open={createLotOpen} onClose={() => SetCreateLotOpen(false)} />
        </Box>
    )
}

export default Lot
