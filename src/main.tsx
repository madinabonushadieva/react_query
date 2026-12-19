import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import GlobalStyles from '@mui/material/GlobalStyles'
import { AuthProvider } from './auth.jsx'
import App from './App.jsx'
import theme from './theme.js'
import './i18n/index.js'
import './index.css'

// QueryClient — cache va barcha query'larni boshqaradi
const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // Server sekin uyg'onishi mumkin, shuning uchun xatoda faqat 1 marta qayta urinadi
            retry: 1,
        },
    },
})

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <StyledEngineProvider enableCssLayer>
                <GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
                <ThemeProvider theme={theme}>
                    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                        <AuthProvider>
                            <App />
                        </AuthProvider>
                    </BrowserRouter>
                </ThemeProvider>
            </StyledEngineProvider>
        </QueryClientProvider>
    </StrictMode>
)
