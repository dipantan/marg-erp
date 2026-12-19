import React, { useState, useEffect, useCallback } from 'react'
import { Store, Plus, CheckCircle, RefreshCw } from 'lucide-react'
import type { OnboardedStore, OperationMode } from '@shared/types'

interface StoresViewProps {
  onStoreSwitched: () => Promise<void>
}

export const StoresView: React.FC<StoresViewProps> = ({ onStoreSwitched }) => {
  const [stores, setStores] = useState<OnboardedStore[]>([])
  const [loading, setLoading] = useState(false)
  const [newStoreName, setNewStoreName] = useState('')
  const [newStoreAddress, setNewStoreAddress] = useState('')
  const [newStorePhone, setNewStorePhone] = useState('')
  const [newStoreGstin, setNewStoreGstin] = useState('')
  const [newStoreRetailDl, setNewStoreRetailDl] = useState('')
  const [newStoreWholesaleDl, setNewStoreWholesaleDl] = useState('')
  const [newStoreMode, setNewStoreMode] = useState<OperationMode>('BOTH')
  const [message, setMessage] = useState('')

  const loadStores = useCallback(async () => {
    if (!window.api?.erp?.listStores) return
    setLoading(true)
    try {
      const res = await window.api.erp.listStores()
      if (res.success && res.data) {
        setStores(res.data)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStores()
  }, [loadStores])

  const handleOnboardStore = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!newStoreName.trim()) return
    setMessage('')
    const res = await window.api.erp.createStore({
      name: newStoreName.trim(),
      address: newStoreAddress.trim(),
      phone: newStorePhone.trim(),
      gstin: newStoreGstin.trim(),
      retailDlNo: newStoreRetailDl.trim(),
      wholesaleDlNo: newStoreWholesaleDl.trim(),
      operationMode: newStoreMode
    })
    if (res.success) {
      setNewStoreName('')
      setNewStoreAddress('')
      setNewStorePhone('')
      setNewStoreGstin('')
      setNewStoreRetailDl('')
      setNewStoreWholesaleDl('')
      setMessage('✓ New store onboarded and saved successfully!')
      await loadStores()
    } else {
      setMessage('Error: ' + res.error)
    }
  }

  const handleSwitchStore = async (storeId: number): Promise<void> => {
    setMessage('')
    const res = await window.api.erp.setActiveStore(storeId)
    if (res.success && res.data) {
      setMessage(`✓ Active store switched to ${res.data.name}. Print headers & daily ops synced!`)
      await loadStores()
      await onStoreSwitched()
    }
  }

  return (
    <div className="app-content">
      {message && (
        <div
          style={{
            padding: '10px 16px',
            background: 'var(--success-bg)',
            border: '1px solid var(--success-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--success)',
            fontSize: '0.86rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <CheckCircle size={16} />
          <span>{message}</span>
        </div>
      )}

      {/* Saved / Onboarded Stores List */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Store size={18} color="#38bdf8" />
            <h2 className="card-title">Onboarded Individual Stores (Multi-Store Daily Ops)</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="badge badge-info">{stores.length} Store(s)</span>
            <button className="btn btn-secondary btn-sm" onClick={loadStores} disabled={loading}>
              <RefreshCw size={13} className={loading ? 'spinning' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Store Name</th>
                <th>Operation Mode</th>
                <th>Address</th>
                <th>GSTIN</th>
                <th>Phone</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stores.map((s) => (
                <tr key={s.id}>
                  <td className="font-semibold">{s.name}</td>
                  <td>
                    <span className="badge badge-info">{s.operationMode}</span>
                  </td>
                  <td className="text-xs text-slate-300">{s.address || '-'}</td>
                  <td className="font-mono text-xs">{s.gstin || '-'}</td>
                  <td>{s.phone || '-'}</td>
                  <td>
                    {s.isActive ? (
                      <span className="badge badge-success">Active for Daily Ops</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleSwitchStore(s.id)}
                      >
                        Set Active
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Onboard New Store Form */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Onboard New Store / Branch</h2>
        </div>
        <form
          onSubmit={handleOnboardStore}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}
        >
          <div className="input-group">
            <label className="input-label">Store Name *</label>
            <input
              type="text"
              className="input-text"
              placeholder="e.g. M/S BHOWMIK MEDICAL"
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label">Daily Operation Mode</label>
            <select
              className="input-text"
              value={newStoreMode}
              onChange={(e) => setNewStoreMode(e.target.value as OperationMode)}
            >
              <option value="BOTH">Retail + Wholesale (Both)</option>
              <option value="RETAIL">Retail Only (Pack + Cutting)</option>
              <option value="WHOLESALE">Wholesale Only (Full Pack)</option>
            </select>
          </div>

          <div className="input-group">
            <label className="input-label">Phone Number</label>
            <input
              type="text"
              className="input-text"
              placeholder="e.g. 9733178706"
              value={newStorePhone}
              onChange={(e) => setNewStorePhone(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="input-label">Address</label>
            <input
              type="text"
              className="input-text"
              placeholder="e.g. BUNIADPUR PIR TALA"
              value={newStoreAddress}
              onChange={(e) => setNewStoreAddress(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="input-label">GSTIN</label>
            <input
              type="text"
              className="input-text"
              placeholder="e.g. 19ALGPS1320N1ZT"
              value={newStoreGstin}
              onChange={(e) => setNewStoreGstin(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="input-label">Retail DL (Form 20/21)</label>
            <input
              type="text"
              className="input-text"
              placeholder="e.g. WB/DDP/NBO/R/791800"
              value={newStoreRetailDl}
              onChange={(e) => setNewStoreRetailDl(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="input-label">Wholesale DL (Form 20B/21B)</label>
            <input
              type="text"
              className="input-text"
              placeholder="Optional"
              value={newStoreWholesaleDl}
              onChange={(e) => setNewStoreWholesaleDl(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gridColumn: 'span 2', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} />
              <span>Save &amp; Onboard Store</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
