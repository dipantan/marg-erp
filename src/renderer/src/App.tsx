import React, { useState, useEffect, useCallback } from 'react'
import { FunctionKeyToolbar } from './components/FunctionKeyToolbar'
import { DesktopKeyboardModal } from './components/DesktopKeyboardModal'
import { Sidebar, type NavTab } from './components/Sidebar'
import { Header } from './components/Header'
import { StatusBar } from './components/StatusBar'
import { DashboardView } from './views/DashboardView'
import { ItemsView } from './views/ItemsView'
import { InvoicesView } from './views/InvoicesView'
import { CustomersView } from './views/CustomersView'
import { BalanceSheetView } from './views/BalanceSheetView'
import { ExpiryReturnsView } from './views/ExpiryReturnsView'
import { ReportsView } from './views/ReportsView'
import { StoresView } from './views/StoresView'
import { DatabaseView } from './views/DatabaseView'
import { StoreSettingsView } from './views/StoreSettingsView'
import { CashMemoPrint } from './components/CashMemoPrint'
import type {
  AppInfo,
  DatabaseStats,
  StoreSettings,
  ProductWithBatches,
  ProductBatch,
  Customer,
  Invoice,
  CreateProductInput,
  CreateBatchInput,
  CreateCustomerInput,
  CreateInvoiceInput,
  UpdateStatus
} from '@shared/types'

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard')
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null)
  const [dbStats, setDbStats] = useState<DatabaseStats | null>(null)
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(null)

  // Data states
  const [items, setItems] = useState<ProductWithBatches[]>([])
  const [expiringSoonItems, setExpiringSoonItems] = useState<ProductBatch[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])

  // Print memo modal from dashboard or anywhere
  const [activePrintInvoice, setActivePrintInvoice] = useState<Invoice | null>(null)

  // Search queries
  const [itemSearch, setItemSearch] = useState('')
  const [customerSearch, setCustomerSearch] = useState('')

  // Loading states
  const [loadingItems, setLoadingItems] = useState(false)
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [loadingInvoices, setLoadingInvoices] = useState(false)

  // Modal triggers from Header & Menubar
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false)
  const [isItemModalTriggered, setIsItemModalTriggered] = useState(false)
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false)

  // Fetch App Info & Stats
  const loadStats = useCallback(async () => {
    if (!window.api?.db) return
    const res = await window.api.db.getStats()
    if (res.success && res.data) {
      setDbStats(res.data)
    }
  }, [])

  const loadAppInfo = useCallback(async () => {
    if (!window.api?.app) return
    const res = await window.api.app.getInfo()
    if (res.success && res.data) {
      setAppInfo(res.data)
    }
  }, [])

  const loadStoreSettings = useCallback(async () => {
    if (!window.api?.store) return
    const res = await window.api.store.getSettings()
    if (res.success && res.data) {
      setStoreSettings(res.data)
    }
  }, [])

  // Fetch items
  const loadItems = useCallback(async (query?: string) => {
    if (!window.api?.items) return
    setLoadingItems(true)
    const res = await window.api.items.list(query)
    if (res.success && res.data) {
      setItems(res.data)
    }
    setLoadingItems(false)
  }, [])

  const loadExpiringSoon = useCallback(async () => {
    if (!window.api?.items) return
    const res = await window.api.items.getExpiringSoon()
    if (res.success && res.data) {
      setExpiringSoonItems(res.data)
    }
  }, [])

  // Fetch customers
  const loadCustomers = useCallback(async (query?: string) => {
    if (!window.api?.customers) return
    setLoadingCustomers(true)
    const res = await window.api.customers.list(query)
    if (res.success && res.data) {
      setCustomers(res.data)
    }
    setLoadingCustomers(false)
  }, [])

  // Fetch invoices
  const loadInvoices = useCallback(async () => {
    if (!window.api?.invoices) return
    setLoadingInvoices(true)
    const res = await window.api.invoices.list()
    if (res.success && res.data) {
      setInvoices(res.data)
    }
    setLoadingInvoices(false)
  }, [])

  // Initial mount
  useEffect(() => {
    let isMounted = true
    const initData = async (): Promise<void> => {
      if (!isMounted) return
      await Promise.all([
        loadAppInfo(),
        loadStats(),
        loadStoreSettings(),
        loadItems(),
        loadExpiringSoon(),
        loadCustomers(),
        loadInvoices()
      ])
    }
    initData()
    return () => {
      isMounted = false
    }
  }, [
    loadAppInfo,
    loadStats,
    loadStoreSettings,
    loadItems,
    loadExpiringSoon,
    loadCustomers,
    loadInvoices
  ])

  // Search debounce for items
  useEffect(() => {
    const timer = setTimeout(() => {
      loadItems(itemSearch)
    }, 200)
    return () => clearTimeout(timer)
  }, [itemSearch, loadItems])

  // Search debounce for customers
  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers(customerSearch)
    }, 200)
    return () => clearTimeout(timer)
  }, [customerSearch, loadCustomers])

  // Handlers for Add / Delete
  const handleAddItem = async (input: CreateProductInput): Promise<boolean> => {
    const res = await window.api.items.create(input)
    if (res.success) {
      await loadItems()
      await loadExpiringSoon()
      await loadStats()
      return true
    }
    return false
  }

  const handleDeleteItem = async (id: number): Promise<boolean> => {
    const res = await window.api.items.delete(id)
    if (res.success) {
      await loadItems(itemSearch)
      await loadExpiringSoon()
      await loadStats()
      return true
    }
    return false
  }

  const handleAddCustomer = async (input: CreateCustomerInput): Promise<boolean> => {
    const res = await window.api.customers.create(input)
    if (res.success) {
      await loadCustomers()
      await loadStats()
      return true
    }
    return false
  }

  const handleDeleteCustomer = async (id: number): Promise<boolean> => {
    const res = await window.api.customers.delete(id)
    if (res.success) {
      await loadCustomers(customerSearch)
      await loadStats()
      return true
    }
    return false
  }

  const handleAddBatch = async (input: CreateBatchInput): Promise<boolean> => {
    if (!window.api?.items) return false
    const res = await window.api.items.createBatch(input)
    if (res.success) {
      await loadItems(itemSearch)
      await loadExpiringSoon()
      await loadStats()
      return true
    }
    return false
  }

  const handleCreateInvoice = async (input: CreateInvoiceInput): Promise<boolean> => {
    const res = await window.api.invoices.create(input)
    if (res.success) {
      await loadInvoices()
      await loadItems()
      await loadStats()
      return true
    }
    return false
  }

  const handleUpdateStore = async (settings: Partial<StoreSettings>): Promise<boolean> => {
    const res = await window.api.store.updateSettings(settings)
    if (res.success && res.data) {
      setStoreSettings(res.data)
      return true
    }
    return false
  }

  // 1-Click Instant Desktop Backup
  const handleBackup = useCallback(async (): Promise<void> => {
    if (!window.api?.db?.exportBackup) return
    const res = await window.api.db.exportBackup()
    if (res.success && res.data) {
      alert(
        `[Marg ERP Offline SQLite]\nDatabase backup created successfully:\n${res.data.savedPath}`
      )
      await loadStats()
    } else {
      alert('Backup failed: ' + (res.error || 'Unknown error'))
    }
  }, [loadStats])

  // Listen for background auto-updater status broadcasts
  useEffect(() => {
    if (window.api?.updater?.onStatusChange) {
      const cleanup = window.api.updater.onStatusChange((status) => {
        setUpdateStatus(status)
      })
      return cleanup
    }
    return undefined
  }, [])

  // Native Electron System Menu Action Listener
  useEffect(() => {
    if (!window.api?.menu?.onAction) return
    const cleanup = window.api.menu.onAction((action: string) => {
      switch (action) {
        case 'nav:dashboard':
          setCurrentTab('dashboard')
          break
        case 'nav:items':
        case 'nav:items:near-expiry':
        case 'nav:items:low-stock':
          setCurrentTab('items')
          break
        case 'nav:invoices':
          setCurrentTab('invoices')
          break
        case 'nav:customers':
          setCurrentTab('customers')
          break
        case 'nav:settings':
          setCurrentTab('settings')
          break
        case 'nav:database':
          setCurrentTab('database')
          break
        case 'action:new-invoice':
          setCurrentTab('invoices')
          setIsInvoiceModalOpen(true)
          break
        case 'action:new-item':
          setCurrentTab('items')
          setIsItemModalTriggered(true)
          break
        case 'action:backup':
          handleBackup()
          break
        case 'action:help':
          setIsHelpModalOpen(true)
          break
        case 'action:about': {
          window.api.app.getInfo().then((res) => {
            const ver = res.data?.version || appInfo?.version || '0.1.6'
            alert(
              `Marg ERP Desktop v${ver}\n100% Offline SQLite 3 WAL Engine\nBuilt for Indian Retail Pharmacy`
            )
          })
          break
        }
        case 'action:check-updates':
          if (window.api?.updater) {
            Promise.all([window.api.app.getInfo(), window.api.updater.checkForUpdates()]).then(
              ([infoRes, updateRes]) => {
                const currentVer = infoRes.data?.version || appInfo?.version || '0.1.6'
                if (updateRes.data?.status === 'not-available') {
                  alert(`Marg ERP is up to date!\nCurrent version: v${updateRes.data.version || currentVer}`)
                } else if (updateRes.data?.status === 'available') {
                  alert(
                    `Update Available!\nMarg ERP v${updateRes.data.version} is available and downloading in background.`
                  )
                } else if (updateRes.error) {
                  const is404 =
                    updateRes.error.includes('404') || updateRes.error.includes('releases.atom')
                  if (is404) {
                    alert(`Marg ERP is up to date!\nCurrent version: v${currentVer}`)
                  } else {
                    alert(`Marg ERP Update:\n${updateRes.error}`)
                  }
                }
              }
            )
          }
          break
      }
    })
    return cleanup
  }, [handleBackup, appInfo])

  // Global Alt+1..6 module switch listener (standard Windows desktop ERP shortcut)
  useEffect(() => {
    const handleAltNav = (e: KeyboardEvent): void => {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === '1') {
          e.preventDefault()
          setCurrentTab('dashboard')
        } else if (e.key === '2') {
          e.preventDefault()
          setCurrentTab('invoices')
        } else if (e.key === '3') {
          e.preventDefault()
          setCurrentTab('items')
        } else if (e.key === '4') {
          e.preventDefault()
          setCurrentTab('customers')
        } else if (e.key === '5') {
          e.preventDefault()
          setCurrentTab('balanceSheet')
        } else if (e.key === '6') {
          e.preventDefault()
          setCurrentTab('expiryReturns')
        } else if (e.key === '7') {
          e.preventDefault()
          setCurrentTab('settings')
        } else if (e.key === '8') {
          e.preventDefault()
          setCurrentTab('database')
        } else if (e.key === '9') {
          e.preventDefault()
          setCurrentTab('reports')
        } else if (e.key === '0') {
          e.preventDefault()
          setCurrentTab('stores')
        }
      }
    }
    window.addEventListener('keydown', handleAltNav)
    return () => window.removeEventListener('keydown', handleAltNav)
  }, [])

  const lowStockItems = items.filter((i) => i.totalStockStrips <= (i.reorderLevel || 10))

  return (
    <div className="windows-app-shell">
      {/* Function Key Action Ribbon */}
      <FunctionKeyToolbar
        currentTab={currentTab}
        onNavigate={setCurrentTab}
        onNewInvoice={() => {
          setCurrentTab('invoices')
          setIsInvoiceModalOpen(true)
        }}
        onNewItem={() => {
          setCurrentTab('items')
          setIsItemModalTriggered(true)
        }}
        onBackup={handleBackup}
        onOpenHelp={() => setIsHelpModalOpen(true)}
      />

      {/* 4. Desktop Workspace Container: Nav Panel + Main Workspace */}
      <div className="desktop-workspace-container">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          dbConnected={!!dbStats}
          storeName={storeSettings?.storeName}
        />

        <main className="desktop-main-workspace">
          <Header currentTab={currentTab} />

          <div className="desktop-content-area">
            {currentTab === 'dashboard' && (
              <DashboardView
                stats={dbStats}
                recentInvoices={invoices}
                lowStockItems={lowStockItems}
                expiringSoonItems={expiringSoonItems}
                onNavigate={setCurrentTab}
                onNewInvoice={() => {
                  setCurrentTab('invoices')
                  setIsInvoiceModalOpen(true)
                }}
                onPrintInvoice={(inv) => setActivePrintInvoice(inv)}
              />
            )}

            {currentTab === 'items' && (
              <ItemsView
                items={items}
                isLoading={loadingItems}
                searchQuery={itemSearch}
                onSearchChange={setItemSearch}
                onAddItem={handleAddItem}
                onAddBatch={handleAddBatch}
                onDeleteItem={handleDeleteItem}
                isModalOpen={isItemModalTriggered}
                setIsModalOpen={setIsItemModalTriggered}
              />
            )}

            {currentTab === 'invoices' && (
              <InvoicesView
                invoices={invoices}
                items={items}
                store={storeSettings}
                isLoading={loadingInvoices}
                isCreateModalOpen={isInvoiceModalOpen}
                setIsCreateModalOpen={setIsInvoiceModalOpen}
                onCreateInvoice={handleCreateInvoice}
              />
            )}

            {currentTab === 'customers' && (
              <CustomersView
                customers={customers}
                isLoading={loadingCustomers}
                searchQuery={customerSearch}
                onSearchChange={setCustomerSearch}
                onAddCustomer={handleAddCustomer}
                onDeleteCustomer={handleDeleteCustomer}
              />
            )}

            {currentTab === 'balanceSheet' && (
              <BalanceSheetView
                customers={customers}
                onRefreshCustomers={() => loadCustomers(customerSearch)}
              />
            )}

            {currentTab === 'expiryReturns' && (
              <ExpiryReturnsView
                store={storeSettings}
                onStockUpdated={() => {
                  loadItems()
                  loadExpiringSoon()
                  loadStats()
                }}
              />
            )}

            {currentTab === 'reports' && (
              <ReportsView
                items={items}
                invoices={invoices}
                onStockUpdated={() => {
                  loadItems()
                  loadExpiringSoon()
                  loadStats()
                }}
              />
            )}

            {currentTab === 'stores' && (
              <StoresView
                onStoreSwitched={async () => {
                  await loadStoreSettings()
                  await loadItems()
                  await loadInvoices()
                }}
              />
            )}

            {currentTab === 'settings' && (
              <StoreSettingsView store={storeSettings} onUpdateStore={handleUpdateStore} />
            )}

            {currentTab === 'database' && (
              <DatabaseView
                stats={dbStats}
                appInfo={appInfo}
                onRefresh={async () => {
                  await Promise.all([
                    loadStats(),
                    loadAppInfo(),
                    loadItems(),
                    loadExpiringSoon(),
                    loadCustomers(),
                    loadInvoices()
                  ])
                }}
              />
            )}
          </div>
        </main>
      </div>

      {/* 5. Full-width Windows Multi-pane Status Bar */}
      <StatusBar
        appInfo={appInfo}
        dbStats={dbStats}
        storeName={storeSettings?.storeName}
        storeCity={storeSettings?.city}
        updateStatus={updateStatus}
        onBackup={handleBackup}
      />

      {/* Global Modals */}
      <DesktopKeyboardModal isOpen={isHelpModalOpen} onClose={() => setIsHelpModalOpen(false)} />

      {/* Global Print Modal if triggered from Dashboard */}
      {activePrintInvoice && (
        <CashMemoPrint
          invoice={activePrintInvoice}
          store={storeSettings}
          onClose={() => setActivePrintInvoice(null)}
        />
      )}
    </div>
  )
}

export default App
