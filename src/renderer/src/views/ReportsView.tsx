import React, { useState, useEffect, useCallback } from 'react'
import {
  BarChart3,
  History,
  RotateCcw,
  FileCheck2,
  RefreshCw,
  Plus,
  TrendingUp,
  IndianRupee,
  SlidersHorizontal
} from 'lucide-react'
import type {
  ReportsSummary,
  StockMovement,
  SalesReturn,
  PrescriptionRecord,
  ProductWithBatches,
  Invoice
} from '@shared/types'

interface ReportsViewProps {
  items: ProductWithBatches[]
  invoices: Invoice[]
  onStockUpdated: () => void
}

type ReportSubTab = 'gst-profit' | 'stock-ledger' | 'sales-returns' | 'prescriptions'

export const ReportsView: React.FC<ReportsViewProps> = ({
  items,
  invoices,
  onStockUpdated
}) => {
  const [subTab, setSubTab] = useState<ReportSubTab>('gst-profit')
  const [reports, setReports] = useState<ReportsSummary | null>(null)
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [salesReturns, setSalesReturns] = useState<SalesReturn[]>([])
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([])
  const [loading, setLoading] = useState(false)

  // Stock Adjustment Form
  const [showAdjModal, setShowAdjModal] = useState(false)
  const [adjProductId, setAdjProductId] = useState<number>(0)
  const [adjBatchId, setAdjBatchId] = useState<number>(0)
  const [adjDelta, setAdjDelta] = useState<number>(0)
  const [adjNotes, setAdjNotes] = useState('')

  // Sales Return Form
  const [showReturnModal, setShowReturnModal] = useState(false)
  const [retInvoiceId, setRetInvoiceId] = useState<number>(0)
  const [retRefundMode, setRetRefundMode] = useState<'CASH' | 'CREDIT_ADJUST'>('CASH')
  const [retReason, setRetReason] = useState('Customer returned unopened strip')

  const loadAll = useCallback(async () => {
    if (!window.api?.erp) return
    setLoading(true)
    try {
      const [repRes, movRes, retRes, rxRes] = await Promise.all([
        window.api.erp.getReportsSummary(),
        window.api.erp.listStockMovements(),
        window.api.erp.listSalesReturns(),
        window.api.erp.listPrescriptions()
      ])
      if (repRes.success && repRes.data) setReports(repRes.data)
      if (movRes.success && movRes.data) setMovements(movRes.data)
      if (retRes.success && retRes.data) setSalesReturns(retRes.data)
      if (rxRes.success && rxRes.data) setPrescriptions(rxRes.data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const selectedAdjProduct = items.find((p) => p.id === adjProductId)
  const selectedRetInvoice = invoices.find((inv) => inv.id === retInvoiceId)

  const handleCreateAdjustment = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!adjProductId || !adjBatchId || adjDelta === 0) return
    const res = await window.api.erp.createStockAdjustment({
      productId: adjProductId,
      batchId: adjBatchId,
      qtyLooseDelta: adjDelta,
      notes: adjNotes || 'Physical stock audit adjustment'
    })
    if (res.success) {
      setShowAdjModal(false)
      setAdjDelta(0)
      setAdjNotes('')
      await loadAll()
      onStockUpdated()
    } else {
      alert('Adjustment failed: ' + res.error)
    }
  }

  const handleCreateSalesReturn = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!selectedRetInvoice || !selectedRetInvoice.items?.length) {
      alert('Please select a valid invoice with items')
      return
    }
    const firstItem = selectedRetInvoice.items[0]
    const res = await window.api.erp.createSalesReturn({
      originalInvoiceId: selectedRetInvoice.id,
      originalInvoiceNo: selectedRetInvoice.invoiceNumber,
      customerId: selectedRetInvoice.customerId,
      customerName: selectedRetInvoice.patientName,
      refundMode: retRefundMode,
      reason: retReason,
      items: [
        {
          productId: firstItem.productId || 0,
          productName: firstItem.productName,
          batchId: firstItem.batchId || 0,
          batchNo: firstItem.batchNo,
          qtyPack: firstItem.qtyPack,
          qtyLoose: firstItem.qtyLoose,
          refundAmount: firstItem.amount
        }
      ]
    })
    if (res.success) {
      setShowReturnModal(false)
      await loadAll()
      onStockUpdated()
    } else {
      alert('Sales return failed: ' + res.error)
    }
  }

  return (
    <div className="app-content">
      {/* Sub-navigation Tabs */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            className={`btn btn-sm ${subTab === 'gst-profit' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('gst-profit')}
          >
            <BarChart3 size={14} />
            <span>GST &amp; Profit Reports</span>
          </button>
          <button
            className={`btn btn-sm ${subTab === 'stock-ledger' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('stock-ledger')}
          >
            <History size={14} />
            <span>Stock Movement Ledger ({movements.length})</span>
          </button>
          <button
            className={`btn btn-sm ${subTab === 'sales-returns' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('sales-returns')}
          >
            <RotateCcw size={14} />
            <span>Sales Returns &amp; Credit Notes ({salesReturns.length})</span>
          </button>
          <button
            className={`btn btn-sm ${subTab === 'prescriptions' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('prescriptions')}
          >
            <FileCheck2 size={14} />
            <span>Schedule H / H1 Register ({prescriptions.length})</span>
          </button>
        </div>

        <button className="btn btn-secondary btn-sm" onClick={loadAll} disabled={loading}>
          <RefreshCw size={13} className={loading ? 'spinning' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* TAB 1: GST & PROFIT REPORTS */}
      {subTab === 'gst-profit' && reports && (
        <>
          <div className="metrics-grid">
            <div className="metric-card" style={{ '--card-accent': '#6366f1' } as React.CSSProperties}>
              <div className="metric-label">
                <span>Total Sales Revenue</span>
                <IndianRupee size={16} color="#6366f1" />
              </div>
              <div className="metric-value">₹{reports.totalRevenue.toLocaleString('en-IN')}</div>
              <div className="metric-sub">
                B2C Retail: ₹{reports.b2cTotal.toLocaleString('en-IN')} • B2B Wholesale: ₹
                {reports.b2bTotal.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="metric-card" style={{ '--card-accent': '#f59e0b' } as React.CSSProperties}>
              <div className="metric-label">
                <span>Total GST Collected</span>
                <BarChart3 size={16} color="#f59e0b" />
              </div>
              <div className="metric-value">₹{reports.totalTax.toLocaleString('en-IN')}</div>
              <div className="metric-sub">CGST + SGST Output Tax Liability</div>
            </div>

            <div className="metric-card" style={{ '--card-accent': '#10b981' } as React.CSSProperties}>
              <div className="metric-label">
                <span>Estimated Gross Profit</span>
                <TrendingUp size={16} color="#10b981" />
              </div>
              <div className="metric-value">₹{reports.totalGrossProfit.toLocaleString('en-IN')}</div>
              <div className="metric-sub">Based on batch purchase rate vs net sale</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {/* GST Slab Summary */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">GSTR-1 Tax Slab Summary</h3>
              </div>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>GST %</th>
                      <th>Taxable</th>
                      <th>CGST</th>
                      <th>SGST</th>
                      <th>Total Tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.gstSlabs.map((s) => (
                      <tr key={s.gstPercent}>
                        <td>
                          <span className="badge badge-info">{s.gstPercent}%</span>
                        </td>
                        <td>₹{s.taxableAmount.toFixed(2)}</td>
                        <td>₹{s.cgstAmount.toFixed(2)}</td>
                        <td>₹{s.sgstAmount.toFixed(2)}</td>
                        <td className="font-semibold">₹{s.totalTax.toFixed(2)}</td>
                      </tr>
                    ))}
                    {reports.gstSlabs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center text-slate-400 py-4">
                          No GST invoice data yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* HSN Summary */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">HSN-Wise Sales Summary</h3>
              </div>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>HSN</th>
                      <th>Qty (Strips)</th>
                      <th>Taxable</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.hsnSummary.map((h) => (
                      <tr key={h.hsnCode}>
                        <td className="font-mono">{h.hsnCode}</td>
                        <td>{h.totalQtyStrips}</td>
                        <td>₹{h.taxableAmount.toFixed(2)}</td>
                        <td className="font-semibold">₹{h.totalAmount.toFixed(2)}</td>
                      </tr>
                    ))}
                    {reports.hsnSummary.length === 0 && (
                      <tr>
                        <td colSpan={4} className="text-center text-slate-400 py-4">
                          No HSN data yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Medicine Profitability Table */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Medicine-Wise Profitability &amp; Margin</h3>
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Medicine Name</th>
                    <th>Qty Sold</th>
                    <th>Revenue</th>
                    <th>Purchase Cost</th>
                    <th>Gross Profit</th>
                    <th>Margin %</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.productProfits.map((p) => (
                    <tr key={p.productName}>
                      <td className="font-semibold">{p.productName}</td>
                      <td>{p.totalQtyStrips}</td>
                      <td>₹{p.revenue.toFixed(2)}</td>
                      <td>₹{p.purchaseCost.toFixed(2)}</td>
                      <td className={p.grossProfit >= 0 ? 'text-emerald-400 font-semibold' : 'text-red-400'}>
                        ₹{p.grossProfit.toFixed(2)}
                      </td>
                      <td>
                        <span className="badge badge-success">{p.marginPercent}%</span>
                      </td>
                    </tr>
                  ))}
                  {reports.productProfits.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center text-slate-400 py-4">
                        No sales data recorded yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: STOCK MOVEMENT LEDGER */}
      {subTab === 'stock-ledger' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Stock Movement Audit Ledger (Lowest Unit: Tablets/Units)</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowAdjModal(true)}>
              <SlidersHorizontal size={14} />
              <span>Audited Stock Adjustment</span>
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Medicine</th>
                  <th>Batch</th>
                  <th>Type</th>
                  <th>Delta (Units)</th>
                  <th>Balance After</th>
                  <th>Ref / Notes</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="text-xs text-slate-400">{m.createdAt}</td>
                    <td className="font-semibold">{m.productName}</td>
                    <td className="font-mono">{m.batchNo}</td>
                    <td>
                      <span className="badge badge-info">{m.movementType}</span>
                    </td>
                    <td
                      className={
                        m.qtyLooseDelta >= 0
                          ? 'text-emerald-400 font-mono font-semibold'
                          : 'text-red-400 font-mono font-semibold'
                      }
                    >
                      {m.qtyLooseDelta >= 0 ? `+${m.qtyLooseDelta}` : m.qtyLooseDelta}
                    </td>
                    <td className="font-mono">{m.balanceAfter}</td>
                    <td className="text-xs text-slate-300">
                      {m.referenceNo ? `${m.referenceNo} — ` : ''}
                      {m.notes}
                    </td>
                  </tr>
                ))}
                {movements.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-slate-400 py-6">
                      No stock movements logged yet. Create a stock adjustment or sale to see audit entries.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SALES RETURNS & CREDIT NOTES */}
      {subTab === 'sales-returns' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Sales Returns &amp; Credit Notes</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowReturnModal(true)}>
              <Plus size={14} />
              <span>New Sales Return</span>
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Credit Note #</th>
                  <th>Date</th>
                  <th>Original Invoice</th>
                  <th>Customer / Patient</th>
                  <th>Refund Mode</th>
                  <th>Amount</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {salesReturns.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono font-semibold text-indigo-400">{r.creditNoteNo}</td>
                    <td>{r.returnDate}</td>
                    <td className="font-mono">{r.originalInvoiceNo}</td>
                    <td>{r.customerName}</td>
                    <td>
                      <span className="badge badge-info">{r.refundMode}</span>
                    </td>
                    <td className="font-semibold text-emerald-400">
                      ₹{r.totalRefundAmount.toFixed(2)}
                    </td>
                    <td className="text-xs text-slate-300">{r.reason}</td>
                  </tr>
                ))}
                {salesReturns.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-slate-400 py-6">
                      No sales returns recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SCHEDULE H / H1 / X PRESCRIPTION REGISTER */}
      {subTab === 'prescriptions' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Schedule H / H1 / X Prescription Supply Register</h3>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Invoice #</th>
                  <th>Schedule</th>
                  <th>Patient</th>
                  <th>Doctor / Prescriber</th>
                  <th>Restricted Drugs Supplied</th>
                </tr>
              </thead>
              <tbody>
                {prescriptions.map((rx) => (
                  <tr key={rx.id}>
                    <td className="text-xs text-slate-400">{rx.createdAt}</td>
                    <td className="font-mono">{rx.invoiceNo}</td>
                    <td>
                      <span className="badge badge-warning">{rx.scheduleType}</span>
                    </td>
                    <td>
                      {rx.patientName} {rx.patientPhone ? `(${rx.patientPhone})` : ''}
                    </td>
                    <td>
                      {rx.doctorName} {rx.doctorRegNo ? `[${rx.doctorRegNo}]` : ''}
                    </td>
                    <td className="text-xs">{rx.drugNames}</td>
                  </tr>
                ))}
                {prescriptions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center text-slate-400 py-6">
                      No Schedule H / H1 / X prescriptions logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {showAdjModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '460px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Audited Stock Adjustment</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowAdjModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateAdjustment} className="flex flex-col gap-3 p-4">
              <div>
                <label className="form-label">Medicine</label>
                <select
                  className="form-input"
                  value={adjProductId}
                  onChange={(e) => {
                    const id = Number(e.target.value)
                    setAdjProductId(id)
                    const prod = items.find((p) => p.id === id)
                    setAdjBatchId(prod?.batches?.[0]?.id || 0)
                  }}
                  required
                >
                  <option value={0}>Select medicine...</option>
                  {items.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              {selectedAdjProduct && (
                <div>
                  <label className="form-label">Batch</label>
                  <select
                    className="form-input"
                    value={adjBatchId}
                    onChange={(e) => setAdjBatchId(Number(e.target.value))}
                    required
                  >
                    {selectedAdjProduct.batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.batchNo} (Exp: {b.expDate} • Stock: {b.stockLooseUnits} units)
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="form-label">Quantity Delta (Loose Units, e.g. +10 or -5)</label>
                <input
                  type="number"
                  className="form-input"
                  value={adjDelta}
                  onChange={(e) => setAdjDelta(Number(e.target.value))}
                  required
                />
              </div>
              <div>
                <label className="form-label">Audit Reason</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Physical audit count / damaged strip"
                  value={adjNotes}
                  onChange={(e) => setAdjNotes(e.target.value)}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAdjModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sales Return Modal */}
      {showReturnModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Create Sales Return / Credit Note</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowReturnModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSalesReturn} className="flex flex-col gap-3 p-4">
              <div>
                <label className="form-label">Select Original Invoice</label>
                <select
                  className="form-input"
                  value={retInvoiceId}
                  onChange={(e) => setRetInvoiceId(Number(e.target.value))}
                  required
                >
                  <option value={0}>Choose invoice...</option>
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} — {inv.patientName} (₹{inv.grandTotal})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Refund Mode</label>
                <select
                  className="form-input"
                  value={retRefundMode}
                  onChange={(e) => setRetRefundMode(e.target.value as 'CASH' | 'CREDIT_ADJUST')}
                >
                  <option value="CASH">Cash / UPI Refund</option>
                  <option value="CREDIT_ADJUST">Adjust Against Customer Due</option>
                </select>
              </div>
              <div>
                <label className="form-label">Return Reason</label>
                <input
                  type="text"
                  className="form-input"
                  value={retReason}
                  onChange={(e) => setRetReason(e.target.value)}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowReturnModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Process Return &amp; Restore Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
