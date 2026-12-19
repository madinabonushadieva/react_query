import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { TFunction } from 'i18next'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import { useTranslation } from 'react-i18next'
import { errorText } from '../api/axios.js'
import { COURIERS_KEY, getCouriers } from '../services/courierService'
import type { Courier, Order, OrderPayload, OrderStatus } from '../types'
import { ORDER_STATUSES } from './OrderRow.jsx'

interface OrderFormValues {
    customerName: string
    address: string
    price: string
    status: OrderStatus
    isPaid: boolean
    courier: string
}

type TextField = 'customerName' | 'address' | 'price' | 'status' | 'courier'
type FormErrors = Partial<Record<'customerName' | 'address' | 'price', string>>

interface OrderFormProps {
    order: Order | null
    onSubmit: (payload: OrderPayload) => Promise<void>
    onCancel: () => void
}

interface OrderFormDialogProps {
    open: boolean
    order: Order | null
    onOpenChange: (open: boolean) => void
    onSubmit: (payload: OrderPayload) => Promise<void>
}

const STATUS_LABEL_KEY: Record<string, string> = {
    pending: 'orders.statusPending',
    on_the_way: 'orders.statusOnTheWay',
    delivered: 'orders.statusDelivered',
    cancelled: 'orders.statusCancelled',
}

const EMPTY: OrderFormValues = {
    customerName: '',
    address: '',
    price: '',
    status: 'pending',
    isPaid: false,
    courier: '',
}

function toFormValues(order: Order | null): OrderFormValues {
    if (!order) return EMPTY
    return {
        customerName: order.customerName ?? '',
        address: order.address ?? '',
        price: order.price != null ? String(order.price) : '',
        status: order.status ?? 'pending',
        isPaid: !!order.isPaid,
        courier: order.courier?._id ?? '',
    }
}

function validate(v: OrderFormValues, t: TFunction): FormErrors {
    const errors: FormErrors = {}
    if (v.customerName.trim().length < 2) errors.customerName = t('orders.errCustomer')
    if (v.address.trim().length < 3) errors.address = t('orders.errAddress')
    if (v.price === '' || Number(v.price) <= 0) errors.price = t('orders.errPrice')
    return errors
}

function OrderForm({ order, onSubmit, onCancel }: OrderFormProps) {
    const { t } = useTranslation()
    const [values, setValues] = useState<OrderFormValues>(() => toFormValues(order))
    const [errors, setErrors] = useState<FormErrors>({})
    const [serverError, setServerError] = useState<string>('')
    const [busy, setBusy] = useState<boolean>(false)

    // Kuryerlar ro'yxati — Kuryerlar bo'limi bilan bir xil cache'dan olinadi
    const { data: couriers = [], isLoading: couriersLoading } = useQuery<Courier[]>({
        queryKey: COURIERS_KEY,
        queryFn: getCouriers,
    })

    const change =
        (field: TextField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            const val = e.target.value
            setValues((prev) => ({ ...prev, [field]: val }))
            setErrors((prev) => ({ ...prev, [field]: undefined }))
        }

    const togglePaid = (e: React.ChangeEvent<HTMLInputElement>) => {
        setValues((prev) => ({ ...prev, isPaid: e.target.checked }))
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const found = validate(values, t)
        setErrors(found)
        if (Object.keys(found).length) return

        setBusy(true)
        setServerError('')
        const payload: OrderPayload = {
            customerName: values.customerName.trim(),
            address: values.address.trim(),
            price: Number(values.price),
            status: values.status,
            isPaid: values.isPaid,
        }
        if (values.courier) payload.courier = values.courier
        try {
            await onSubmit(payload)
        } catch (err) {
            setServerError(errorText(err))
            setBusy(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
            <TextField
                label={t('orders.customerLabel')}
                placeholder={t('orders.customerPh')}
                value={values.customerName}
                onChange={change('customerName')}
                error={!!errors.customerName}
                helperText={errors.customerName}
                autoFocus
            />
            <TextField
                label={t('orders.addressLabel')}
                placeholder={t('orders.addressPh')}
                value={values.address}
                onChange={change('address')}
                error={!!errors.address}
                helperText={errors.address}
                multiline
                minRows={2}
            />
            <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                    label={t('orders.priceLabel')}
                    type="number"
                    slotProps={{ htmlInput: { min: 0, step: 'any' } }}
                    value={values.price}
                    onChange={change('price')}
                    error={!!errors.price}
                    helperText={errors.price}
                />
                <TextField
                    select
                    label={t('orders.statusLabel')}
                    value={values.status}
                    onChange={change('status')}
                    slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
                >
                    {ORDER_STATUSES.map((s: string) => (
                        <option key={s} value={s}>
                            {t(STATUS_LABEL_KEY[s])}
                        </option>
                    ))}
                </TextField>
            </div>
            <TextField
                select
                label={t('orders.courierLabel')}
                value={values.courier}
                onChange={change('courier')}
                slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
                helperText={couriersLoading ? t('orders.couriersLoading') : t('orders.selectCourier')}
            >
                <option value="">{t('orders.noCourier')}</option>
                {couriers.map((c) => (
                    <option key={c._id} value={c._id}>
                        {c.fullname}
                    </option>
                ))}
            </TextField>
            <FormControlLabel
                control={<Switch checked={values.isPaid} onChange={togglePaid} color="warning" />}
                label={t('orders.isPaidLabel')}
            />

            {serverError && <Alert severity="error">{serverError}</Alert>}

            <div className="mt-1 flex justify-end gap-3">
                <Button variant="outlined" color="inherit" className="text-subtle" onClick={onCancel} disabled={busy}>
                    {t('actions.cancel')}
                </Button>
                <Button
                    type="submit"
                    variant="contained"
                    disabled={busy}
                    startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}
                >
                    {order ? t('form.update') : t('form.save')}
                </Button>
            </div>
        </form>
    )
}

function OrderFormDialog({ open, order, onOpenChange, onSubmit }: OrderFormDialogProps) {
    const { t } = useTranslation()
    return (
        <Dialog open={open} onClose={() => onOpenChange(false)} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ fontWeight: 700, pb: 0 }}>
                {order ? t('orders.editTitle') : t('orders.addTitle')}
            </DialogTitle>
            <DialogContent>
                <p className="mb-4 text-sm text-subtle">
                    {order ? t('orders.editDesc') : t('orders.addDesc')}
                </p>
                <OrderForm
                    key={`${open}-${order?._id || 'new'}`}
                    order={order}
                    onSubmit={onSubmit}
                    onCancel={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    )
}

export default OrderFormDialog
