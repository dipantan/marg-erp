import { getDatabase } from '../database'
import type {
  StockMovement,
  CreateStockAdjustmentInput,
  PrescriptionRecord,
  SalesReturn,
  CreateSalesReturnInput,
  ReportsSummary,
  GstSlabSummary,
  HsnSalesSummary,
  ProductProfitSummary,
  OnboardedStore,
  CreateStoreInput
} from '@shared/types'

export const erpEnhancementsRepository = {
  // 1. Stock Movements & Audited Adjustments
  listStockMovements(productId?: number): StockMovement[] {
    const db = getDatabase()
    const sql = productId
      ? `SELECT id, product_id as productId, batch_id as batchId, product_name as productName,
                batch_no as batchNo, movement_type as movementType, qty_loose_delta as qtyLooseDelta,
                balance_after as balanceAfter, reference_no as referenceNo, notes, created_at as createdAt
         FROM stock_movements WHERE product_id = ? ORDER BY id DESC LIMIT 200`
      : `SELECT id, product_id as productId, batch_id as batchId, product_name as productName,
                batch_no as batchNo, movement_type as movementType, qty_loose_delta as qtyLooseDelta,
                balance_after as balanceAfter, reference_no as referenceNo, notes, created_at as createdAt
         FROM stock_movements ORDER BY id DESC LIMIT 200`
    return (productId ? db.prepare(sql).all(productId) : db.prepare(sql).all()) as StockMovement[]
  },

  createStockAdjustment(input: CreateStockAdjustmentInput): StockMovement {
    const db = getDatabase()
    const tx = db.transaction(() => {
      const batch = db
        .prepare(
          `SELECT pb.id, pb.batch_no, pb.stock_loose_units, p.name as product_name
           FROM product_batches pb JOIN products p ON p.id = pb.product_id
           WHERE pb.id = ? AND pb.product_id = ?`
        )
        .get(input.batchId, input.productId) as
        | { id: number; batch_no: string; stock_loose_units: number; product_name: string }
        | undefined

      if (!batch) throw new Error('Batch not found for stock adjustment')

      const newBalance = Math.max(0, batch.stock_loose_units + input.qtyLooseDelta)
      db.prepare(`UPDATE product_batches SET stock_loose_units = ? WHERE id = ?`).run(
        newBalance,
        input.batchId
      )

      const refNo = `ADJ-${Date.now().toString().slice(-6)}`
      const info = db
        .prepare(
          `INSERT INTO stock_movements (product_id, batch_id, product_name, batch_no, movement_type, qty_loose_delta, balance_after, reference_no, notes)
           VALUES (?, ?, ?, ?, 'ADJUSTMENT', ?, ?, ?, ?)`
        )
        .run(
          input.productId,
          input.batchId,
          batch.product_name,
          batch.batch_no,
          input.qtyLooseDelta,
          newBalance,
          refNo,
          input.notes || 'Manual stock audit adjustment'
        )

      return db
        .prepare(
          `SELECT id, product_id as productId, batch_id as batchId, product_name as productName,
                  batch_no as batchNo, movement_type as movementType, qty_loose_delta as qtyLooseDelta,
                  balance_after as balanceAfter, reference_no as referenceNo, notes, created_at as createdAt
           FROM stock_movements WHERE id = ?`
        )
        .get(info.lastInsertRowid) as StockMovement
    })
    return tx()
  },

  // 2. Schedule H / H1 / X Prescription Register
  listPrescriptions(): PrescriptionRecord[] {
    const db = getDatabase()
    return db
      .prepare(
        `SELECT id, invoice_id as invoiceId, invoice_no as invoiceNo, patient_name as patientName,
                patient_age_gender as patientAgeGender, patient_phone as patientPhone,
                doctor_name as doctorName, doctor_reg_no as doctorRegNo,
                drug_names as drugNames, schedule_type as scheduleType, created_at as createdAt
         FROM prescriptions ORDER BY id DESC LIMIT 300`
      )
      .all() as PrescriptionRecord[]
  },

  // 3. Sales Returns & Credit Notes
  listSalesReturns(): SalesReturn[] {
    const db = getDatabase()
    return db
      .prepare(
        `SELECT id, credit_note_no as creditNoteNo, return_date as returnDate,
                original_invoice_id as originalInvoiceId, original_invoice_no as originalInvoiceNo,
                customer_id as customerId, customer_name as customerName,
                total_refund_amount as totalRefundAmount, refund_mode as refundMode,
                reason, created_at as createdAt
         FROM sales_returns ORDER BY id DESC LIMIT 200`
      )
      .all() as SalesReturn[]
  },

  createSalesReturn(input: CreateSalesReturnInput): SalesReturn {
    const db = getDatabase()
    const tx = db.transaction(() => {
      if (!input.items || input.items.length === 0) {
        throw new Error('At least one item is required for a sales return')
      }

      const totalRefund =
        Math.round(input.items.reduce((sum, i) => sum + (i.refundAmount || 0), 0) * 100) / 100
      const creditNoteNo = `CN-${Date.now().toString().slice(-6)}`
      const returnDate = new Date().toISOString().split('T')[0]

      const retInfo = db
        .prepare(
          `INSERT INTO sales_returns (credit_note_no, return_date, original_invoice_id, original_invoice_no, customer_id, customer_name, total_refund_amount, refund_mode, reason)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          creditNoteNo,
          returnDate,
          input.originalInvoiceId || null,
          input.originalInvoiceNo,
          input.customerId || null,
          input.customerName,
          totalRefund,
          input.refundMode,
          input.reason || 'Customer return'
        )

      const returnId = Number(retInfo.lastInsertRowid)

      const insertItemStmt = db.prepare(
        `INSERT INTO sales_return_items (return_id, product_id, product_name, batch_id, batch_no, qty_pack, qty_loose, refund_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )

      for (const item of input.items) {
        insertItemStmt.run(
          returnId,
          item.productId,
          item.productName,
          item.batchId,
          item.batchNo,
          item.qtyPack,
          item.qtyLoose,
          item.refundAmount
        )

        // Restore stock in product_batches
        const prod = db
          .prepare(`SELECT units_per_pack FROM products WHERE id = ?`)
          .get(item.productId) as { units_per_pack: number } | undefined
        const unitsPerPack = prod?.units_per_pack || 10
        const looseToRestore = item.qtyPack * unitsPerPack + item.qtyLoose

        if (looseToRestore > 0) {
          const batch = db
            .prepare(`SELECT stock_loose_units FROM product_batches WHERE id = ?`)
            .get(item.batchId) as { stock_loose_units: number } | undefined
          if (batch) {
            const newBal = batch.stock_loose_units + looseToRestore
            db.prepare(`UPDATE product_batches SET stock_loose_units = ? WHERE id = ?`).run(
              newBal,
              item.batchId
            )
            db.prepare(
              `INSERT INTO stock_movements (product_id, batch_id, product_name, batch_no, movement_type, qty_loose_delta, balance_after, reference_no, notes)
               VALUES (?, ?, ?, ?, 'SALES_RETURN', ?, ?, ?, ?)`
            ).run(
              item.productId,
              item.batchId,
              item.productName,
              item.batchNo,
              looseToRestore,
              newBal,
              creditNoteNo,
              `Return against ${input.originalInvoiceNo}`
            )
          }
        }
      }

      // Adjust customer due balance if CREDIT_ADJUST
      if (input.refundMode === 'CREDIT_ADJUST' && input.customerId) {
        db.prepare(
          `UPDATE customers SET current_balance = MAX(0, current_balance - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?`
        ).run(totalRefund, input.customerId)
      }

      return db
        .prepare(
          `SELECT id, credit_note_no as creditNoteNo, return_date as returnDate,
                  original_invoice_id as originalInvoiceId, original_invoice_no as originalInvoiceNo,
                  customer_id as customerId, customer_name as customerName,
                  total_refund_amount as totalRefundAmount, refund_mode as refundMode,
                  reason, created_at as createdAt
           FROM sales_returns WHERE id = ?`
        )
        .get(returnId) as SalesReturn
    })
    return tx()
  },

  // 4. GST & Profit Reports
  getReportsSummary(): ReportsSummary {
    const db = getDatabase()

    const gstSlabs = db
      .prepare(
        `SELECT
           ii.gst_percent as gstPercent,
           ROUND(SUM(ii.amount / (1.0 + ii.gst_percent / 100.0)), 2) as taxableAmount,
           ROUND(SUM((ii.amount - (ii.amount / (1.0 + ii.gst_percent / 100.0))) / 2.0), 2) as cgstAmount,
           ROUND(SUM((ii.amount - (ii.amount / (1.0 + ii.gst_percent / 100.0))) / 2.0), 2) as sgstAmount,
           ROUND(SUM(ii.amount - (ii.amount / (1.0 + ii.gst_percent / 100.0))), 2) as totalTax,
           COUNT(DISTINCT ii.invoice_id) as invoiceCount
         FROM invoice_items ii
         GROUP BY ii.gst_percent
         ORDER BY ii.gst_percent ASC`
      )
      .all() as GstSlabSummary[]

    const hsnSummary = db
      .prepare(
        `SELECT
           ii.hsn as hsnCode,
           SUM(ii.qty_strip) as totalQtyStrips,
           ROUND(SUM(ii.amount / (1.0 + ii.gst_percent / 100.0)), 2) as taxableAmount,
           ROUND(SUM((ii.amount - (ii.amount / (1.0 + ii.gst_percent / 100.0))) / 2.0), 2) as cgstAmount,
           ROUND(SUM((ii.amount - (ii.amount / (1.0 + ii.gst_percent / 100.0))) / 2.0), 2) as sgstAmount,
           ROUND(SUM(ii.amount), 2) as totalAmount
         FROM invoice_items ii
         GROUP BY ii.hsn
         ORDER BY totalAmount DESC`
      )
      .all() as HsnSalesSummary[]

    const productProfits = db
      .prepare(
        `SELECT
           ii.product_name as productName,
           SUM(ii.qty_strip) as totalQtyStrips,
           ROUND(SUM(ii.amount), 2) as revenue,
           ROUND(SUM((ii.qty_strip + (ii.qty_loose * 1.0 / COALESCE(NULLIF(p.units_per_pack, 0), 10))) * COALESCE(pb.purchase_rate, ii.mrp * 0.72)), 2) as purchaseCost,
           ROUND(SUM(ii.amount) - SUM((ii.qty_strip + (ii.qty_loose * 1.0 / COALESCE(NULLIF(p.units_per_pack, 0), 10))) * COALESCE(pb.purchase_rate, ii.mrp * 0.72)), 2) as grossProfit,
           0 as marginPercent
         FROM invoice_items ii
         LEFT JOIN products p ON p.id = ii.product_id
         LEFT JOIN product_batches pb ON pb.id = ii.batch_id
         GROUP BY ii.product_name
         ORDER BY grossProfit DESC
         LIMIT 50`
      )
      .all() as ProductProfitSummary[]

    productProfits.forEach((p) => {
      p.marginPercent = p.revenue > 0 ? Math.round((p.grossProfit / p.revenue) * 1000) / 10 : 0
    })

    const totals = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN invoice_type = 'WHOLESALE' THEN grand_total ELSE 0 END), 0) as b2bTotal,
           COALESCE(SUM(CASE WHEN invoice_type != 'WHOLESALE' OR invoice_type IS NULL THEN grand_total ELSE 0 END), 0) as b2cTotal,
           COALESCE(SUM(grand_total), 0) as totalRevenue,
           COALESCE(SUM(cgst_total + sgst_total), 0) as totalTax
         FROM invoices`
      )
      .get() as { b2bTotal: number; b2cTotal: number; totalRevenue: number; totalTax: number }

    const totalGrossProfit =
      Math.round(productProfits.reduce((s, p) => s + p.grossProfit, 0) * 100) / 100

    return {
      gstSlabs,
      hsnSummary,
      productProfits,
      b2bTotal: Math.round(totals.b2bTotal * 100) / 100,
      b2cTotal: Math.round(totals.b2cTotal * 100) / 100,
      totalRevenue: Math.round(totals.totalRevenue * 100) / 100,
      totalTax: Math.round(totals.totalTax * 100) / 100,
      totalGrossProfit
    }
  },

  // 5. Multi-Store Onboarding & Active Store Switching
  listStores(): OnboardedStore[] {
    const db = getDatabase()
    const count = (db.prepare(`SELECT COUNT(*) as c FROM stores`).get() as { c: number }).c
    if (count === 0) {
      const s = db.prepare(`SELECT * FROM store_settings WHERE id = 1`).get() as
        | {
            store_name?: string
            address_line1?: string
            mobile?: string
            gstin?: string
            drug_lic_no?: string
            drug_lic_no_wholesale?: string
          }
        | undefined
      db.prepare(
        `INSERT INTO stores (name, address, phone, gstin, retail_dl_no, wholesale_dl_no, operation_mode, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 'BOTH', 1)`
      ).run(
        s?.store_name || 'M/S JANATA MEDICAL STORES',
        s?.address_line1 || '',
        s?.mobile || '',
        s?.gstin || '',
        s?.drug_lic_no || '',
        s?.drug_lic_no_wholesale || ''
      )
    }
    return db
      .prepare(
        `SELECT id, name, address, phone, gstin, retail_dl_no as retailDlNo,
                wholesale_dl_no as wholesaleDlNo, operation_mode as operationMode,
                is_active as isActive, created_at as createdAt
         FROM stores ORDER BY id ASC`
      )
      .all() as OnboardedStore[]
  },

  createStore(input: CreateStoreInput): OnboardedStore {
    const db = getDatabase()
    const info = db
      .prepare(
        `INSERT INTO stores (name, address, phone, gstin, retail_dl_no, wholesale_dl_no, operation_mode, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        input.name,
        input.address || '',
        input.phone || '',
        input.gstin || '',
        input.retailDlNo || '',
        input.wholesaleDlNo || '',
        input.operationMode || 'BOTH'
      )
    return db
      .prepare(
        `SELECT id, name, address, phone, gstin, retail_dl_no as retailDlNo,
                wholesale_dl_no as wholesaleDlNo, operation_mode as operationMode,
                is_active as isActive, created_at as createdAt
         FROM stores WHERE id = ?`
      )
      .get(info.lastInsertRowid) as OnboardedStore
  },

  setActiveStore(storeId: number): OnboardedStore {
    const db = getDatabase()
    const tx = db.transaction(() => {
      db.prepare(`UPDATE stores SET is_active = 0`).run()
      db.prepare(`UPDATE stores SET is_active = 1 WHERE id = ?`).run(storeId)
      const store = db
        .prepare(
          `SELECT id, name, address, phone, gstin, retail_dl_no as retailDlNo,
                  wholesale_dl_no as wholesaleDlNo, operation_mode as operationMode,
                  is_active as isActive, created_at as createdAt
           FROM stores WHERE id = ?`
        )
        .get(storeId) as OnboardedStore | undefined
      if (!store) throw new Error('Store not found')

      // Sync active store into store_settings so CashMemoPrint & StatusBar use it
      db.prepare(
        `UPDATE store_settings
         SET store_name = ?,
             address_line1 = COALESCE(NULLIF(?, ''), address_line1),
             mobile = COALESCE(NULLIF(?, ''), mobile),
             gstin = COALESCE(NULLIF(?, ''), gstin),
             drug_lic_no = COALESCE(NULLIF(?, ''), drug_lic_no),
             drug_lic_no_wholesale = COALESCE(NULLIF(?, ''), drug_lic_no_wholesale),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = 1`
      ).run(
        store.name,
        store.address,
        store.phone,
        store.gstin,
        store.retailDlNo,
        store.wholesaleDlNo
      )

      return store
    })
    return tx()
  }
}
