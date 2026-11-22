import type { ReactNode } from "react"
import { Box, Flex, Grid, Skeleton, Text } from "@chakra-ui/react"

type DetailCardProps = {
    title: string
    action?: ReactNode
    children: ReactNode
}

// White card used by every section of the market detail page.
export const DetailCard = ({ title, action, children }: DetailCardProps) => (
    <Box
        as="section"
        bg="white"
        border="1px solid"
        borderColor="neutral.200"
        borderRadius="xl"
        boxShadow="sm"
        p={{ base: 4, md: 6 }}
        minW={0}
        h="full"
    >
        <Flex justify="space-between" align="center" gap={3} mb={4}>
            <Text as="h2" fontSize="md" fontWeight="semibold" color="neutral.900">{title}</Text>
            {action}
        </Flex>
        {children}
    </Box>
)

type InfoRowProps = {
    label: string
    value: ReactNode
    isLoading?: boolean
}

// Label on the left, value on the right; wraps on narrow cards.
export const InfoRow = ({ label, value, isLoading = false }: InfoRowProps) => (
    <Grid templateColumns="minmax(7rem, 38%) 1fr" columnGap={3} py={1} alignItems="baseline">
        <Text fontSize="sm" color="neutral.500">{label}</Text>
        <Skeleton loading={isLoading} minH="5">
            <Text fontSize="sm" color="neutral.900" wordBreak="break-word">{value}</Text>
        </Skeleton>
    </Grid>
)

type InlineErrorProps = {
    message: string
    retryLabel: string
    onRetry: () => void
}

export const InlineError = ({ message, retryLabel, onRetry }: InlineErrorProps) => (
    <Flex
        mt={3} px={3} py={2} gap={3} align="center" justify="space-between"
        bg="error.50" border="1px solid" borderColor="error.200" borderRadius="md"
    >
        <Text fontSize="xs" color="error.600">{message}</Text>
        <Text
            as="button"
            fontSize="xs"
            fontWeight="semibold"
            color="primary.700"
            cursor="pointer"
            flexShrink={0}
            onClick={onRetry}
        >
            {retryLabel}
        </Text>
    </Flex>
)
