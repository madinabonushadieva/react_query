import { http } from '../api/axios.js'
import type { Order, OrderPayload } from '../types'

// React Query cache kaliti
export const ORDERS_KEY = ['orders'] as const

export const getOrders = async (): Promise<Order[]> => {
    const { data } = await http.get<Order[]>('/orders')
    return Array.isArray(data) ? data : []
}

export const createOrder = async (order: OrderPayload): Promise<Order> =>
    (await http.post<Order>('/orders', order)).data

export const updateOrder = async (id: string, order: OrderPayload): Promise<Order> =>
    (await http.put<Order>(`/orders/${id}`, order)).data

export const deleteOrder = async (id: string): Promise<unknown> =>
    (await http.delete(`/orders/${id}`)).data
