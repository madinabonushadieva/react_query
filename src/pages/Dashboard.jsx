import { useState } from 'react'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Box from '@mui/material/Box'
import { useTranslation } from 'react-i18next'
import CouriersSection from '../components/CouriersSection'
import OrdersSection from '../components/OrdersSection'

function Dashboard() {
    const { t } = useTranslation()
    const [tab, setTab] = useState(0)

    return (
        <Box>
            <Tabs
                value={tab}
                onChange={(_, v) => setTab(v)}
                variant="fullWidth"
                sx={{
                    borderBottom: 1,
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                }}
            >
                <Tab label={t('tabs.couriers')} />
                <Tab label={t('tabs.orders')} />
            </Tabs>

            {tab === 0 && <CouriersSection />}
            {tab === 1 && <OrdersSection />}
        </Box>
    )
}

export default Dashboard
