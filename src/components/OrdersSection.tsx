import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import CircularProgress from '@mui/material/CircularProgress'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import { PackageOpen, Plus, RefreshCw, Search } from 'lucide-react'
import { useTranslation, Trans } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '../auth.jsx'
import { errorText } from '../api/axios.js'
import {
    ORDERS_KEY,
    getOrders,
    createOrder,
    updateOrder,
    deleteOrder,
} from '../services/orderService'
import type { Order, OrderPayload } from '../types'
import OrderRow, { ORDER_STATUSES } from './OrderRow.jsx'
import OrderFormDialog from './OrderFormDialog'
import ConfirmDialog from './ConfirmDialog.jsx'

interface FormState {
    open: boolean
    order: Order | null
}

const STATUS_LABEL_KEY: Record<string, string> = {
    pending: 'orders.statusPending',
    on_the_way: 'orders.statusOnTheWay',
    delivered: 'orders.statusDelivered',
    cancelled: 'orders.statusCancelled',
}

const HEAD_CELLS = [
    { key: 'customer', label: 'orders.customer' },
    { key: 'address', label: 'orders.address' },
    { key: 'price', label: 'orders.price' },
    { key: 'status', label: 'orders.status' },
    { key: 'isPaid', label: 'orders.paid' },
    { key: 'courier', label: 'orders.courier' },
]

function OrdersSection() {
    const { t } = useTranslation()
    const { token } = useAuth()
    const queryClient = useQueryClient()

    const [form, setForm] = useState<FormState>({ open: false, order: null })
    const [confirm, setConfirm] = useState<Order | null>(null)
    const [toast, setToast] = useState<string>('')
    const [search, setSearch] = useState<string>('')
    const [statusFilter, setStatusFilter] = useState<string>('')

    // useQuery: ma'lumotni olish. isLoading va error avtomatik beriladi
    const { data, isLoading, isFetching, error, refetch } = useQuery<Order[], AxiosError>({
        queryKey: ORDERS_KEY,
        queryFn: getOrders,
    })
    const orders = data ?? []

    // useMutation: ma'lumot yozish. Muvaffaqiyatli bo'lsa cache eskiradi va ro'yxat qayta yuklanadi
    const invalidateOrders = () => queryClient.invalidateQueries({ queryKey: ORDERS_KEY })

    const createMutation = useMutation({
        mutationFn: (values: OrderPayload) => createOrder(values),
        onSuccess: invalidateOrders,
    })

    const updateMutation = useMutation({
        mutationFn: ({ id, values }: { id: string; values: OrderPayload }) =>
            updateOrder(id, values),
        onSuccess: invalidateOrders,
    })

    const deleteMutation = useMutation({
        mutationFn: (id: string) => deleteOrder(id),
        onSuccess: invalidateOrders,
    })

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        return (data ?? []).filter(
            (o) =>
                (!q || (o.customerName || '').toLowerCase().includes(q)) &&
                (!statusFilter || o.status === statusFilter)
        )
    }, [data, search, statusFilter])

    // Dialog xatoni o'zi ko'rsatishi uchun mutateAsync ishlatiladi (xato yuqoriga uzatiladi)
    async function handleSave(values: OrderPayload) {
        const editing = form.order
        if (editing) {
            await updateMutation.mutateAsync({ id: editing._id, values })
        } else {
            await createMutation.mutateAsync(values)
        }
        setForm({ open: false, order: null })
        setToast(editing ? t('orders.updated') : t('orders.created'))
    }

    async function handleConfirmDelete() {
        if (!confirm) return
        try {
            await deleteMutation.mutateAsync(confirm._id)
            setConfirm(null)
            setToast(t('orders.deleted'))
        } catch {
            // xato deleteMutation.error orqali dialogda ko'rsatiladi
        }
    }

    function handleCloseConfirm() {
        setConfirm(null)
        deleteMutation.reset()
    }

    function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
        setSearch(e.target.value)
    }

    function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
        setStatusFilter(e.target.value)
    }

    return (
        <div className="mx-auto max-w-[1200px] px-5 py-10">
            <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end">
                <div className="grid w-full gap-1.5 lg:max-w-[360px]">
                    <Label htmlFor="order-search">{t('orders.searchLabel')}</Label>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
                        <Input
                            id="order-search"
                            type="search"
                            className="pl-10"
                            placeholder={t('orders.searchPh')}
                            value={search}
                            onChange={handleSearchChange}
                        />
                    </div>
                </div>

                <div className="grid w-full gap-1.5 sm:max-w-[220px]">
                    <Label htmlFor="order-status-filter">{t('orders.filterLabel')}</Label>
                    <select
                        id="order-status-filter"
                        value={statusFilter}
                        onChange={handleStatusChange}
                        className="h-11 rounded-xl border-2 border-input bg-white px-3 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                    >
                        <option value="">{t('orders.all')}</option>
                        {ORDER_STATUSES.map((s: string) => (
                            <option key={s} value={s}>
                                {t(STATUS_LABEL_KEY[s])}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex flex-1 items-center justify-end">
                    {token && (
                        <Button
                            variant="contained"
                            startIcon={<Plus className="size-4" />}
                            onClick={() => setForm({ open: true, order: null })}
                        >
                            {t('orders.new')}
                        </Button>
                    )}
                </div>
            </div>

            {isLoading && (
                <div className="flex justify-center py-20" aria-busy="true">
                    <CircularProgress />
                </div>
            )}

            {error && (
                <Alert
                    severity="error"
                    className="mb-6"
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            disabled={isFetching}
                            startIcon={<RefreshCw className="size-4" />}
                            onClick={() => refetch()}
                        >
                            {t('orders.retry')}
                        </Button>
                    }
                >
                    {errorText(error)}
                </Alert>
            )}

            {!isLoading && !error && orders.length === 0 && (
                <div className="rounded-2xl border border-line bg-white px-5 py-12 text-center text-subtle">
                    <PackageOpen className="mx-auto mb-3 size-10 text-sand" />
                    <p>{t('orders.empty')}</p>
                </div>
            )}

            {!isLoading && !error && orders.length > 0 && filtered.length === 0 && (
                <div className="rounded-2xl border border-line bg-white px-5 py-12 text-center text-subtle">
                    <Search className="mx-auto mb-3 size-10 text-sand" />
                    <p>{t('orders.noResults')}</p>
                </div>
            )}

            {!isLoading && !error && filtered.length > 0 && (
                <TableContainer
                    component={Paper}
                    elevation={0}
                    className="!rounded-2xl !border !border-line overflow-x-auto"
                    sx={{ maxWidth: '100%', overflowX: 'auto' }}
                >
                    <Table sx={{ minWidth: 860 }} size="medium" aria-label={t('orders.tableLabel')}>
                        <TableHead>
                            <TableRow className="bg-muted">
                                {HEAD_CELLS.map((h) => (
                                    <TableCell key={h.key} sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                                        {t(h.label)}
                                    </TableCell>
                                ))}
                                {token && (
                                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                                        {t('orders.actions')}
                                    </TableCell>
                                )}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filtered.map((order) => (
                                <OrderRow
                                    key={order._id}
                                    order={order}
                                    onEdit={token ? (o: Order) => setForm({ open: true, order: o }) : undefined}
                                    onDelete={token ? setConfirm : undefined}
                                />
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            <OrderFormDialog
                open={form.open}
                order={form.order}
                onOpenChange={(open: boolean) => setForm((f) => ({ ...f, open }))}
                onSubmit={handleSave}
            />

            <ConfirmDialog
                open={!!confirm}
                title={t('orders.deleteTitle')}
                text={
                    confirm ? (
                        <Trans
                            i18nKey="orders.deleteText"
                            values={{ name: confirm.customerName }}
                            components={{ b: <b className="text-ink" /> }}
                        />
                    ) : null
                }
                onConfirm={handleConfirmDelete}
                onClose={handleCloseConfirm}
                busy={deleteMutation.isPending}
                error={deleteMutation.error ? errorText(deleteMutation.error) : ''}
            />

            <Snackbar
                open={!!toast}
                autoHideDuration={3000}
                onClose={() => setToast('')}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert severity="success" variant="filled" onClose={() => setToast('')}>
                    {toast}
                </Alert>
            </Snackbar>
        </div>
    )
}

export default OrdersSection
