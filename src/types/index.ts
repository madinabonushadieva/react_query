export interface Courier {
    _id: string
    fullname: string
    email: string
    phone: string
    vehicle: string
}

// Yangi kuryer yaratish / tahrirlash uchun serverga yuboriladigan ma'lumot
export type CourierPayload = Omit<Courier, '_id'>

export type OrderStatus = 'pending' | 'on_the_way' | 'delivered' | 'cancelled'

export interface Order {
    _id: string
    customerName: string
    address: string
    price: number
    status: OrderStatus
    isPaid: boolean
    courier?: Courier | null
}

export interface OrderPayload {
    customerName: string
    address: string
    price: number
    status: OrderStatus
    isPaid: boolean
    courier?: string
}
