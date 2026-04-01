import React from 'react';

/* ── number to Indian words ── */
const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];

function numToWords(n) {
  n = Math.round(n);
  if (n === 0) return 'Zero';
  if (n < 0) return 'Minus ' + numToWords(-n);
  if (n < 20) return ones[n];
  if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
  if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + numToWords(n % 100) : '');
  if (n < 100000) return numToWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + numToWords(n % 1000) : '');
  if (n < 10000000) return numToWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + numToWords(n % 100000) : '');
  return numToWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + numToWords(n % 10000000) : '');
}

function amountInWords(amount) {
  const n = Math.abs(parseFloat(amount || 0));
  const rupees = Math.floor(n);
  const paise = Math.round((n - rupees) * 100);
  let words = 'Rupees ' + numToWords(rupees);
  if (paise > 0) words += ' and ' + numToWords(paise) + ' Paise';
  return words + ' Only';
}

const fmt = (x) => Number(x || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const COMPANY = {
  name: 'Ojiva AI Private Limited',
  address: 'Plot No. 12, Hi-Tech City, Madhapur',
  city: 'Hyderabad – 500081, Telangana',
  phone: '+91 40 1234 5678',
  email: 'accounts@ojiva.ai',
  website: 'www.ojiva.ai',
  gstin: '36AABCO1234A1ZX',
  pan: 'AABCO1234A',
  state: 'Telangana',
  stateCode: '36',
  bank: {
    name: 'HDFC Bank',
    account: '50200098765432',
    ifsc: 'HDFC0001234',
    branch: 'Madhapur, Hyderabad',
  },
};

export default function InvoiceTemplate({ invoice, items = [], forEmail = false }) {
  if (!invoice) return null;

  const cgst  = parseFloat(invoice.cgst_amount  || 0);
  const sgst  = parseFloat(invoice.sgst_amount  || 0);
  const igst  = parseFloat(invoice.igst_amount  || 0);
  const sub   = parseFloat(invoice.subtotal     || 0);
  const total = parseFloat(invoice.total_amount || 0);
  const isIntra = cgst > 0 || sgst > 0;

  const invDate = invoice.invoice_date
    ? new Date(invoice.invoice_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
    : '—';
  const dueDate = invoice.invoice_date
    ? new Date(new Date(invoice.invoice_date).getTime() + 30 * 86400000).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
    : '—';

  const statusColor = invoice.status === 'paid' ? '#166534' : invoice.status === 'cancelled' ? '#991b1b' : '#92400e';
  const statusBg    = invoice.status === 'paid' ? '#dcfce7' : invoice.status === 'cancelled' ? '#fee2e2' : '#fef3c7';

  return (
    <div id="invoice-template" style={{
      fontFamily: '"Helvetica Neue", Arial, sans-serif',
      fontSize: '12px',
      color: '#111',
      maxWidth: '820px',
      margin: '0 auto',
      background: '#fff',
      border: '1px solid #d1d5db',
    }}>

      {/* ── TOP HEADER ── */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        padding: '28px 36px 20px',
        borderBottom: '2px solid #111',
      }}>
        {/* Company */}
        <div>
          <div style={{ fontSize: '22px', fontWeight: '800', letterSpacing: '-0.5px', color: '#111', marginBottom: '6px' }}>
            {COMPANY.name}
          </div>
          <div style={{ fontSize: '11px', color: '#555', lineHeight: '1.7' }}>
            {COMPANY.address}<br />
            {COMPANY.city}<br />
            {COMPANY.phone} &nbsp;|&nbsp; {COMPANY.email}<br />
            <span style={{ fontWeight: '600' }}>GSTIN:</span> {COMPANY.gstin} &nbsp;|&nbsp;
            <span style={{ fontWeight: '600' }}>PAN:</span> {COMPANY.pan}
          </div>
        </div>
        {/* Invoice title */}
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '26px', fontWeight: '800', letterSpacing: '3px', textTransform: 'uppercase', color: '#111', marginBottom: '8px' }}>
            TAX INVOICE
          </div>
          <div style={{ fontSize: '13px', fontWeight: '700', color: '#111', marginBottom: '2px' }}>
            {invoice.invoice_number}
          </div>
          <div style={{ fontSize: '11px', color: '#555' }}>
            Date: {invDate}<br />
            Due: {dueDate}
          </div>
          {invoice.status && (
            <div style={{
              display: 'inline-block',
              marginTop: '8px',
              padding: '3px 12px',
              background: statusBg,
              color: statusColor,
              borderRadius: '3px',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              border: `1px solid ${statusColor}44`,
            }}>
              {invoice.status}
            </div>
          )}
        </div>
      </div>

      {/* ── BILL TO / FROM / SUPPLY ── */}
      <div style={{ display: 'flex', borderBottom: '1px solid #d1d5db' }}>
        {/* Bill To */}
        <div style={{ flex: 1, padding: '16px 20px 16px 36px', borderRight: '1px solid #d1d5db' }}>
          <div style={{ fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: '#555', marginBottom: '8px' }}>
            Bill To
          </div>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#111', marginBottom: '4px' }}>
            {invoice.customer_name}
          </div>
          <div style={{ fontSize: '11px', color: '#555', lineHeight: '1.7' }}>
            {invoice.customer_gstin && <><span style={{ fontWeight: '600' }}>GSTIN:</span> {invoice.customer_gstin}<br /></>}
            {invoice.customer_state && <><span style={{ fontWeight: '600' }}>State:</span> {invoice.customer_state}</>}
          </div>
        </div>

        {/* Supplied By */}
        <div style={{ flex: 1, padding: '16px 20px', borderRight: '1px solid #d1d5db' }}>
          <div style={{ fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: '#555', marginBottom: '8px' }}>
            Supplied By
          </div>
          <div style={{ fontSize: '13px', fontWeight: '700', color: '#111', marginBottom: '4px' }}>
            {COMPANY.name}
          </div>
          <div style={{ fontSize: '11px', color: '#555', lineHeight: '1.7' }}>
            {COMPANY.address}<br />
            {COMPANY.city}<br />
            <span style={{ fontWeight: '600' }}>GSTIN:</span> {COMPANY.gstin}
          </div>
        </div>

        {/* Supply Type */}
        <div style={{ flex: '0 0 160px', padding: '16px 20px 16px 20px' }}>
          <div style={{ fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: '#555', marginBottom: '8px' }}>
            Supply Details
          </div>
          <div style={{ fontSize: '12px', color: '#111', lineHeight: '1.8' }}>
            <span style={{ fontWeight: '600' }}>Type:</span><br />
            {isIntra ? 'Intra-State' : 'Inter-State'}<br />
            <span style={{ fontWeight: '600' }}>Tax:</span><br />
            {isIntra ? 'CGST + SGST' : 'IGST'}<br />
            <span style={{ fontWeight: '600' }}>State Code:</span> {COMPANY.stateCode}
          </div>
        </div>
      </div>

      {/* ── LINE ITEMS TABLE ── */}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#111' }}>
            <th style={{ padding: '9px 10px', color: '#fff', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center', width: '32px', borderRight: '1px solid #333' }}>#</th>
            <th style={{ padding: '9px 12px', color: '#fff', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'left', borderRight: '1px solid #333' }}>Description of Service</th>
            <th style={{ padding: '9px 10px', color: '#fff', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center', width: '70px', borderRight: '1px solid #333' }}>Service</th>
            <th style={{ padding: '9px 10px', color: '#fff', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center', width: '70px', borderRight: '1px solid #333' }}>HSN/SAC</th>
            <th style={{ padding: '9px 10px', color: '#fff', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'right', width: '55px', borderRight: '1px solid #333' }}>Qty</th>
            <th style={{ padding: '9px 12px', color: '#fff', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'right', width: '90px', borderRight: '1px solid #333' }}>Rate (₹)</th>
            <th style={{ padding: '9px 12px', color: '#fff', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'right', width: '105px' }}>Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontSize: '12px', borderBottom: '1px solid #e5e7eb' }}>
                No line items
              </td>
            </tr>
          ) : items.map((item, i) => {
            const amt = parseFloat(item.quantity || 1) * parseFloat(item.rate || 0);
            const bg = i % 2 === 0 ? '#fff' : '#f9fafb';
            const cellStyle = { padding: '9px 12px', fontSize: '12px', color: '#222', borderBottom: '1px solid #e5e7eb', borderRight: '1px solid #e5e7eb', background: bg, verticalAlign: 'top' };
            return (
              <tr key={i}>
                <td style={{ ...cellStyle, textAlign: 'center', color: '#777' }}>{i + 1}</td>
                <td style={{ ...cellStyle }}>{item.description || '—'}</td>
                <td style={{ ...cellStyle, textAlign: 'center' }}>
                  <span style={{ border: '1px solid #d1d5db', color: '#374151', fontSize: '10px', fontWeight: '600', padding: '2px 6px', borderRadius: '3px', background: '#f9fafb' }}>
                    {item.service_type}
                  </span>
                </td>
                <td style={{ ...cellStyle, textAlign: 'center', fontFamily: 'monospace', color: '#555' }}>{item.hsn_sac_code || '998369'}</td>
                <td style={{ ...cellStyle, textAlign: 'right' }}>{Number(item.quantity || 1).toLocaleString('en-IN')}</td>
                <td style={{ ...cellStyle, textAlign: 'right' }}>{fmt(item.rate)}</td>
                <td style={{ ...cellStyle, textAlign: 'right', fontWeight: '600', borderRight: 'none' }}>{fmt(amt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* ── TOTALS SECTION ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 36px', gap: '24px', borderBottom: '1px solid #d1d5db' }}>
        {/* Tax Summary */}
        <div style={{ flex: 1, maxWidth: '320px' }}>
          {items.length > 0 && (
            <div style={{ border: '1px solid #d1d5db', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ background: '#f3f4f6', padding: '7px 12px', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#374151', borderBottom: '1px solid #d1d5db' }}>
                Tax Summary
              </div>
              <div style={{ padding: '10px 12px' }}>
                {isIntra ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '12px', color: '#555' }}>
                      <span>CGST @ {invoice.cgst_rate}%</span>
                      <span style={{ fontWeight: '600', color: '#111' }}>₹ {fmt(cgst)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#555' }}>
                      <span>SGST @ {invoice.sgst_rate}%</span>
                      <span style={{ fontWeight: '600', color: '#111' }}>₹ {fmt(sgst)}</span>
                    </div>
                  </>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#555' }}>
                    <span>IGST @ {invoice.igst_rate}%</span>
                    <span style={{ fontWeight: '600', color: '#111' }}>₹ {fmt(igst)}</span>
                  </div>
                )}
                <div style={{ borderTop: '1px solid #e5e7eb', marginTop: '8px', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', fontWeight: '700', fontSize: '12px', color: '#111' }}>
                  <span>Total GST</span>
                  <span>₹ {fmt(cgst + sgst + igst)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Amount Totals */}
        <div style={{ minWidth: '280px' }}>
          <div style={{ border: '1px solid #d1d5db', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 14px', fontSize: '12px', borderBottom: '1px solid #e5e7eb' }}>
              <span style={{ color: '#555' }}>Taxable Amount</span>
              <span style={{ fontWeight: '600', color: '#111' }}>₹ {fmt(sub)}</span>
            </div>
            {isIntra ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 14px', fontSize: '12px', borderBottom: '1px solid #e5e7eb' }}>
                  <span style={{ color: '#555' }}>CGST @ {invoice.cgst_rate}%</span>
                  <span style={{ fontWeight: '600', color: '#111' }}>₹ {fmt(cgst)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 14px', fontSize: '12px', borderBottom: '1px solid #e5e7eb' }}>
                  <span style={{ color: '#555' }}>SGST @ {invoice.sgst_rate}%</span>
                  <span style={{ fontWeight: '600', color: '#111' }}>₹ {fmt(sgst)}</span>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 14px', fontSize: '12px', borderBottom: '1px solid #e5e7eb' }}>
                <span style={{ color: '#555' }}>IGST @ {invoice.igst_rate}%</span>
                <span style={{ fontWeight: '600', color: '#111' }}>₹ {fmt(igst)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', fontSize: '14px', fontWeight: '800', background: '#111', color: '#fff' }}>
              <span>Grand Total</span>
              <span>₹ {fmt(total)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── AMOUNT IN WORDS ── */}
      <div style={{ padding: '10px 36px', borderBottom: '1px solid #d1d5db', background: '#f9fafb', fontSize: '12px', color: '#374151', fontStyle: 'italic' }}>
        <strong style={{ fontStyle: 'normal' }}>Amount in Words:</strong> {amountInWords(total)}
      </div>

      {/* ── BANK + NOTES ── */}
      <div style={{ display: 'flex', borderBottom: '1px solid #d1d5db' }}>
        <div style={{ flex: 1, padding: '14px 20px 14px 36px', borderRight: '1px solid #d1d5db' }}>
          <div style={{ fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: '#555', marginBottom: '8px' }}>
            Bank Details
          </div>
          <div style={{ fontSize: '11px', color: '#374151', lineHeight: '1.9' }}>
            <strong>Beneficiary:</strong> {COMPANY.name}<br />
            <strong>Bank:</strong> {COMPANY.bank.name} &nbsp;|&nbsp; <strong>Branch:</strong> {COMPANY.bank.branch}<br />
            <strong>Account No.:</strong> {COMPANY.bank.account}<br />
            <strong>IFSC Code:</strong> {COMPANY.bank.ifsc}
          </div>
        </div>
        <div style={{ flex: 1, padding: '14px 36px 14px 20px' }}>
          <div style={{ fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: '#555', marginBottom: '8px' }}>
            Notes
          </div>
          <div style={{ fontSize: '11px', color: '#374151', lineHeight: '1.7' }}>
            {invoice.notes || 'Thank you for your business. Please make payment within 30 days of invoice date. Include invoice number in payment reference.'}
          </div>
        </div>
      </div>

      {/* ── TERMS ── */}
      <div style={{ padding: '12px 36px', borderBottom: '1px solid #d1d5db', fontSize: '10px', color: '#6b7280', lineHeight: '1.8' }}>
        <strong style={{ color: '#374151', fontSize: '10px' }}>Terms &amp; Conditions: &nbsp;</strong>
        1. Payment due within 30 days from invoice date. &nbsp;
        2. Include invoice number in payment reference. &nbsp;
        3. This is a computer-generated invoice. Subject to Hyderabad jurisdiction. &nbsp;
        4. Goods once sold will not be taken back.
      </div>

      {/* ── FOOTER / SIGNATURE ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', padding: '16px 36px 20px' }}>
        <div style={{ fontSize: '10px', color: '#9ca3af', lineHeight: '1.7' }}>
          {COMPANY.name}<br />
          {COMPANY.website}<br />
          Generated: {new Date().toLocaleString('en-IN')}
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ borderTop: '1px solid #374151', width: '180px', marginTop: '44px', paddingTop: '6px', fontSize: '11px', color: '#374151', fontWeight: '600' }}>
            For {COMPANY.name}<br />
            <span style={{ fontSize: '10px', color: '#6b7280', fontWeight: '400' }}>Authorised Signatory</span>
          </div>
        </div>
      </div>
    </div>
  );
}
