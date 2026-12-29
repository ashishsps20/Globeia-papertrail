import type { StaffOrder } from '../../../shared/staff.ts'

export type OrderFilters = { stage: string; risk: string; service: string; search: string }
export const emptyFilters: OrderFilters = { stage: '', risk: '', service: '', search: '' }

export function filterOrders(orders: StaffOrder[], filters: OrderFilters, descending: boolean) {
  const search = filters.search.trim().toLowerCase()
  return orders.filter(order =>
    (!filters.stage || (filters.stage === 'OPEN' ? order.stage !== 'DELIVERED' : order.stage === filters.stage)) &&
    (!filters.risk || order.risk === filters.risk) &&
    (!filters.service || order.service === filters.service) &&
    (!search || order.reference.toLowerCase().includes(search) || order.customerName.toLowerCase().includes(search)),
  ).sort((left, right) => {
    const due = left.dueOn.localeCompare(right.dueOn)
    return (descending ? -due : due) || left.reference.localeCompare(right.reference)
  })
}
