import { http } from '../api/axios.js'
import type { Courier, CourierPayload } from '../types'

// React Query cache kaliti
export const COURIERS_KEY = ['couriers'] as const

export const getCouriers = async (): Promise<Courier[]> => {
    const { data } = await http.get<Courier[]>('/couriers')
    return Array.isArray(data) ? data : []
}

export const createCourier = async (courier: CourierPayload): Promise<Courier> =>
    (await http.post<Courier>('/couriers', courier)).data

export const updateCourier = async (id: string, courier: CourierPayload): Promise<Courier> =>
    (await http.put<Courier>(`/couriers/${id}`, courier)).data

export const deleteCourier = async (id: string): Promise<unknown> =>
    (await http.delete(`/couriers/${id}`)).data
