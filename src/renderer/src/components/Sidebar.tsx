import React from 'react'
import {
  LayoutDashboard,
  Boxes,
  Receipt,
  Users,
  Database,
  Building2,
  Wallet,
  RotateCcw,
  BarChart3,
  Store
} from 'lucide-react'

export type NavTab =
  | 'dashboard'
  | 'invoices'
  | 'items'
  | 'customers'
  | 'balanceSheet'
  | 'expiryReturns'
  | 'reports'
  | 'stores'
  | 'database'
  | 'settings'

interface SidebarProps {
  currentTab: NavTab
  onSelectTab: (tab: NavTab) => void
  dbConnected?: boolean
  storeName?: string
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab }) => {
  return (
    <aside className="desktop-nav-sidebar">
      <div className="nav-tree-section">
        <div className="nav-tree-header">PHARMACY MODULES</div>

        <button
          className={`desktop-nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => onSelectTab('dashboard')}
          title="Alt+1: Daily Overview & Sales"
        >
          <LayoutDashboard size={14} />
          <span className="nav-item-title">Overview</span>
          <span className="nav-shortcut-tag">Alt+1</span>
        </button>

        <button
          className={`desktop-nav-item ${currentTab === 'invoices' ? 'active' : ''}`}
          onClick={() => onSelectTab('invoices')}
          title="Alt+2 / F6: Retail & Wholesale Invoicing"
        >
          <Receipt size={14} />
          <span className="nav-item-title">Invoices & Billing</span>
          <span className="nav-shortcut-tag">Alt+2</span>
        </button>

        <button
          className={`desktop-nav-item ${currentTab === 'items' ? 'active' : ''}`}
          onClick={() => onSelectTab('items')}
          title="Alt+3 / F5: Medicine Stock & Batches"
        >
          <Boxes size={14} />
          <span className="nav-item-title">Medicine Stock</span>
          <span className="nav-shortcut-tag">Alt+3</span>
        </button>

        <button
          className={`desktop-nav-item ${currentTab === 'customers' ? 'active' : ''}`}
          onClick={() => onSelectTab('customers')}
          title="Alt+4 / F7: Patients & Debtors Ledger"
        >
          <Users size={14} />
          <span className="nav-item-title">Patient Ledger</span>
          <span className="nav-shortcut-tag">Alt+4</span>
        </button>

        <button
          className={`desktop-nav-item ${currentTab === 'balanceSheet' ? 'active' : ''}`}
          onClick={() => onSelectTab('balanceSheet')}
          title="Alt+5 / F8: Balance Sheet, Dokan & Customer Dues"
        >
          <Wallet size={14} color="#f59e0b" />
          <span className="nav-item-title">Balance Sheet</span>
          <span className="nav-shortcut-tag">Alt+5</span>
        </button>

        <button
          className={`desktop-nav-item ${currentTab === 'expiryReturns' ? 'active' : ''}`}
          onClick={() => onSelectTab('expiryReturns')}
          title="Alt+6 / F9: Expiry Medicine Return to Supplier"
        >
          <RotateCcw size={14} color="#ef4444" />
          <span className="nav-item-title">Expiry Returns</span>
          <span className="nav-shortcut-tag">Alt+6</span>
        </button>

        <button
          className={`desktop-nav-item ${currentTab === 'reports' ? 'active' : ''}`}
          onClick={() => onSelectTab('reports')}
          title="Alt+9: GST, Profit, Stock Ledger, Sales Returns & Schedule H1"
        >
          <BarChart3 size={14} color="#38bdf8" />
          <span className="nav-item-title">Reports &amp; GST</span>
          <span className="nav-shortcut-tag">Alt+9</span>
        </button>
      </div>

      <div className="nav-tree-section">
        <div className="nav-tree-header">SYSTEM & MASTERS</div>

        <button
          className={`desktop-nav-item ${currentTab === 'stores' ? 'active' : ''}`}
          onClick={() => onSelectTab('stores')}
          title="Alt+0: Onboard & Switch Individual Stores"
        >
          <Store size={14} color="#38bdf8" />
          <span className="nav-item-title">Store Onboarding</span>
          <span className="nav-shortcut-tag">Alt+0</span>
        </button>

        <button
          className={`desktop-nav-item ${currentTab === 'settings' ? 'active' : ''}`}
          onClick={() => onSelectTab('settings')}
          title="Alt+7 / F8: Store Licenses & Form 20/21, 20B/21B"
        >
          <Building2 size={14} />
          <span className="nav-item-title">Store Licences</span>
          <span className="nav-shortcut-tag">Alt+7</span>
        </button>

        <button
          className={`desktop-nav-item ${currentTab === 'database' ? 'active' : ''}`}
          onClick={() => onSelectTab('database')}
          title="Alt+8 / F9: Data Storage & Statistics"
        >
          <Database size={14} />
          <span className="nav-item-title">Data Storage</span>
          <span className="nav-shortcut-tag">Alt+8</span>
        </button>
      </div>
    </aside>
  )
}
