import { providerApi } from "@/api/provider.api"
import type { Provider } from "@/shared/types/provider.types"
import EntitySelect, { type EntitySelectProps } from "./EntitySelect"

type ProviderSelectProps = Omit<
    EntitySelectProps<Provider>,
    "queryKey" | "fetchPage" | "fetchById" | "byIdQueryKey" | "getId" | "getLabel"
>

// Searchable provider picker; finds providers on any page.
const ProviderSelect = (props: ProviderSelectProps) => (
    <EntitySelect<Provider>
        {...props}
        queryKey={["providers"]}
        fetchPage={({ page, pageSize, search }) =>
            providerApi.list({ page, pageSize, search, sortBy: "company", sortOrder: "asc" })}
        fetchById={id => providerApi.getById(String(id))}
        byIdQueryKey={id => ["providers", String(id)]}
        getId={provider => provider.id}
        getLabel={provider => provider.company}
        getDescription={provider => provider.name}
    />
)

export default ProviderSelect
