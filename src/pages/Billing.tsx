import { useEffect, useState } from 'react';
import { Search, Plus, Printer, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface BillItem {
  item_name: string;
  description: string;
  quantity: number;
  unit_price: number;
  item_category: string;
}

export function Billing() {
  const [view, setView] = useState<'list' | 'detail' | 'print'>('list');
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [selectedAdmission, setSelectedAdmission] = useState<any>(null);
  const [billItems, setBillItems] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [newItem, setNewItem] = useState<BillItem>({
    item_name: '',
    description: '',
    quantity: 1,
    unit_price: 0,
    item_category: 'Medicine',
  });
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_method: 'Cash',
    notes: '',
  });

  useEffect(() => {
    loadAdmissions();
  }, []);

  const loadAdmissions = async () => {
    const { data } = await supabase
      .from('admissions')
      .select(`
        *,
        patients (full_name, patient_number, phone),
        rooms (room_number, room_type, rate_per_day)
      `)
      .order('admission_date', { ascending: false });
    setAdmissions(data || []);
  };

  const loadAdmissionDetails = async (admission: any) => {
    setSelectedAdmission(admission);

    const { data: items } = await supabase
      .from('bill_items')
      .select('*')
      .eq('admission_id', admission.id);
    setBillItems(items || []);

    const { data: pmts } = await supabase
      .from('payments')
      .select('*')
      .eq('admission_id', admission.id);
    setPayments(pmts || []);

    setView('detail');
  };

  const addBillItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission) return;

    await supabase.from('bill_items').insert({
      admission_id: selectedAdmission.id,
      item_name: newItem.item_name,
      description: newItem.description,
      quantity: newItem.quantity,
      unit_price: newItem.unit_price,
      total_price: newItem.quantity * newItem.unit_price,
      item_category: newItem.item_category,
    });

    setNewItem({
      item_name: '',
      description: '',
      quantity: 1,
      unit_price: 0,
      item_category: 'Medicine',
    });

    loadAdmissionDetails(selectedAdmission);
  };

  const addPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission) return;

    const { data: receiptNumber } = await supabase.rpc('generate_receipt_number');

    await supabase.from('payments').insert({
      admission_id: selectedAdmission.id,
      payment_type: 'Final',
      amount: parseFloat(paymentForm.amount),
      payment_method: paymentForm.payment_method,
      receipt_number: receiptNumber,
      notes: paymentForm.notes,
    });

    setPaymentForm({ amount: '', payment_method: 'Cash', notes: '' });
    loadAdmissionDetails(selectedAdmission);
  };

  const calculateBedCharges = (admission: any) => {
    if (!admission.admission_date || !admission.rooms) return 0;

    const admissionDate = new Date(admission.admission_date);
    const dischargeDate = admission.discharge_date ? new Date(admission.discharge_date) : new Date();
    const days = Math.ceil((dischargeDate.getTime() - admissionDate.getTime()) / (1000 * 60 * 60 * 24));

    return days * (admission.rooms.rate_per_day || 0);
  };

  const calculateTotals = () => {
    if (!selectedAdmission) return { subtotal: 0, bedCharges: 0, discount: 0, total: 0, paid: 0, balance: 0 };

    const bedCharges = calculateBedCharges(selectedAdmission);
    const itemsTotal = billItems.reduce((sum, item) => sum + parseFloat(item.total_price), 0);
    const subtotal = bedCharges + itemsTotal;
    const discount = (subtotal * (selectedAdmission.discount_percentage || 0)) / 100;
    const total = subtotal - discount;
    const paid = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    const balance = total - paid;

    return { subtotal, bedCharges, discount, total, paid, balance };
  };

  const dischargePatient = async () => {
    if (!selectedAdmission) return;

    const totals = calculateTotals();
    if (totals.balance > 0) {
      alert('Please clear all dues before discharge');
      return;
    }

    await supabase
      .from('admissions')
      .update({
        status: 'Discharged',
        discharge_date: new Date().toISOString(),
      })
      .eq('id', selectedAdmission.id);

    if (selectedAdmission.room_id) {
      await supabase
        .from('rooms')
        .update({ status: 'Available' })
        .eq('id', selectedAdmission.room_id);
    }

    setView('list');
    loadAdmissions();
  };

  const printBill = () => {
    setView('print');
    setTimeout(() => window.print(), 100);
  };

  const filteredAdmissions = admissions.filter(a =>
    a.patients?.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.admission_number.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (view === 'print' && selectedAdmission) {
    const totals = calculateTotals();
    const bedDays = selectedAdmission.admission_date ? Math.ceil(
      ((selectedAdmission.discharge_date ? new Date(selectedAdmission.discharge_date) : new Date()).getTime() -
       new Date(selectedAdmission.admission_date).getTime()) / (1000 * 60 * 60 * 24)
    ) : 0;

    return (
      <div className="p-8 bg-white max-w-4xl mx-auto print:p-0">
        <div className="mb-6 print:hidden">
          <button
            onClick={() => setView('detail')}
            className="px-4 py-2 text-slate-600 hover:text-slate-900"
          >
            Back to Details
          </button>
        </div>

        <div className="border-2 border-slate-800 p-8">
          <div className="text-center mb-8 border-b-2 border-slate-800 pb-6">
            <h1 className="text-3xl font-bold text-slate-900">DocPulse Hospital</h1>
            <p className="text-slate-600 mt-2">Patient Management System</p>
            <p className="text-sm text-slate-600">123 Medical Center, Healthcare City</p>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <h2 className="font-bold text-slate-900 mb-2">PATIENT DETAILS</h2>
              <p className="text-sm"><span className="font-medium">Name:</span> {selectedAdmission.patients?.full_name}</p>
              <p className="text-sm"><span className="font-medium">Patient #:</span> {selectedAdmission.patients?.patient_number}</p>
              <p className="text-sm"><span className="font-medium">Phone:</span> {selectedAdmission.patients?.phone}</p>
            </div>
            <div>
              <h2 className="font-bold text-slate-900 mb-2">ADMISSION DETAILS</h2>
              <p className="text-sm"><span className="font-medium">Admission #:</span> {selectedAdmission.admission_number}</p>
              <p className="text-sm"><span className="font-medium">Doctor:</span> {selectedAdmission.attending_doctor}</p>
              <p className="text-sm"><span className="font-medium">Room:</span> {selectedAdmission.rooms?.room_number} ({selectedAdmission.rooms?.room_type})</p>
              <p className="text-sm"><span className="font-medium">Date:</span> {new Date(selectedAdmission.admission_date).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="font-bold text-slate-900 mb-4 border-b border-slate-300 pb-2">ITEMIZED BILL</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-300">
                  <th className="text-left py-2">Item</th>
                  <th className="text-left py-2">Category</th>
                  <th className="text-right py-2">Qty</th>
                  <th className="text-right py-2">Rate</th>
                  <th className="text-right py-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-200">
                  <td className="py-2">Room Charges</td>
                  <td className="py-2">Accommodation</td>
                  <td className="text-right py-2">{bedDays} days</td>
                  <td className="text-right py-2">₹{selectedAdmission.rooms?.rate_per_day?.toLocaleString()}</td>
                  <td className="text-right py-2">₹{totals.bedCharges.toLocaleString()}</td>
                </tr>
                {billItems.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-200">
                    <td className="py-2">
                      {item.item_name}
                      {item.description && <span className="block text-xs text-slate-500">{item.description}</span>}
                    </td>
                    <td className="py-2">{item.item_category}</td>
                    <td className="text-right py-2">{item.quantity}</td>
                    <td className="text-right py-2">₹{parseFloat(item.unit_price).toLocaleString()}</td>
                    <td className="text-right py-2">₹{parseFloat(item.total_price).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t-2 border-slate-800 pt-4">
            <div className="flex justify-end">
              <div className="w-64">
                <div className="flex justify-between py-2 text-sm">
                  <span>Subtotal:</span>
                  <span>₹{totals.subtotal.toLocaleString()}</span>
                </div>
                {selectedAdmission.discount_percentage > 0 && (
                  <div className="flex justify-between py-2 text-sm text-green-600">
                    <span>Discount ({selectedAdmission.discount_percentage}%):</span>
                    <span>-₹{totals.discount.toLocaleString()}</span>
                  </div>
                )}
                {selectedAdmission.has_insurance && (
                  <div className="flex justify-between py-2 text-sm">
                    <span>Insurance ({selectedAdmission.insurance_company}):</span>
                    <span>₹{selectedAdmission.insurance_coverage_amount?.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-t border-slate-300 font-bold text-lg">
                  <span>Total:</span>
                  <span>₹{totals.total.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-2 text-sm">
                  <span>Paid:</span>
                  <span>₹{totals.paid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-2 border-t border-slate-300 font-bold text-green-600">
                  <span>Balance:</span>
                  <span>₹{totals.balance.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-300 text-center text-sm text-slate-600">
            <p>Thank you for choosing DocPulse Hospital</p>
            <p className="mt-2">For queries, contact: admin@docpulse.com | +91 1234567890</p>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'detail' && selectedAdmission) {
    const totals = calculateTotals();

    return (
      <div className="p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Billing Details</h1>
            <p className="text-slate-600 mt-1">Admission #{selectedAdmission.admission_number}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={printBill}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
            >
              <Printer className="w-5 h-5" />
              Print Bill
            </button>
            {selectedAdmission.status === 'Admitted' && (
              <button
                onClick={dischargePatient}
                disabled={totals.balance > 0}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-slate-300 disabled:cursor-not-allowed"
              >
                Discharge Patient
              </button>
            )}
            <button
              onClick={() => setView('list')}
              className="px-4 py-2 text-slate-600 hover:text-slate-900"
            >
              Back
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-sm font-medium text-slate-600 mb-4">Patient Information</h3>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Name:</span> {selectedAdmission.patients?.full_name}</p>
              <p><span className="font-medium">Patient #:</span> {selectedAdmission.patients?.patient_number}</p>
              <p><span className="font-medium">Doctor:</span> {selectedAdmission.attending_doctor}</p>
              <p><span className="font-medium">Room:</span> {selectedAdmission.rooms?.room_number} ({selectedAdmission.rooms?.room_type})</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-sm font-medium text-slate-600 mb-4">Bill Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Bed Charges:</span>
                <span className="font-medium">₹{totals.bedCharges.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Items Total:</span>
                <span className="font-medium">₹{(totals.subtotal - totals.bedCharges).toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="font-bold">Total:</span>
                <span className="font-bold text-lg">₹{totals.total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-sm font-medium text-slate-600 mb-4">Payment Status</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Total Amount:</span>
                <span>₹{totals.total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-green-600">
                <span>Paid:</span>
                <span className="font-medium">₹{totals.paid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="font-bold">Balance:</span>
                <span className={`font-bold text-lg ${totals.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  ₹{totals.balance.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">Bill Items</h2>
            </div>
            <div className="p-6">
              <form onSubmit={addBillItem} className="mb-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newItem.item_name}
                    onChange={(e) => setNewItem({ ...newItem, item_name: e.target.value })}
                    placeholder="Item name"
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <select
                    value={newItem.item_category}
                    onChange={(e) => setNewItem({ ...newItem, item_category: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="Medicine">Medicine</option>
                    <option value="Procedure">Procedure</option>
                    <option value="Test">Test</option>
                    <option value="Consultation">Consultation</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  placeholder="Description (optional)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({ ...newItem, quantity: parseFloat(e.target.value) })}
                    placeholder="Qty"
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={newItem.unit_price}
                    onChange={(e) => setNewItem({ ...newItem, unit_price: parseFloat(e.target.value) })}
                    placeholder="Rate"
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Item
                </button>
              </form>

              <div className="space-y-2">
                {billItems.map((item) => (
                  <div key={item.id} className="flex justify-between items-start p-3 bg-slate-50 rounded-lg text-sm">
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{item.item_name}</p>
                      <p className="text-xs text-slate-600">{item.item_category} • {item.quantity} × ₹{parseFloat(item.unit_price).toLocaleString()}</p>
                    </div>
                    <p className="font-medium text-slate-900">₹{parseFloat(item.total_price).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">Payments</h2>
            </div>
            <div className="p-6">
              <form onSubmit={addPayment} className="mb-4 space-y-3">
                <input
                  type="number"
                  required
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  placeholder="Amount"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <select
                  value={paymentForm.payment_method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Insurance">Insurance</option>
                </select>
                <input
                  type="text"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  placeholder="Notes (optional)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Payment
                </button>
              </form>

              <div className="space-y-2">
                {payments.map((payment) => (
                  <div key={payment.id} className="flex justify-between items-start p-3 bg-slate-50 rounded-lg text-sm">
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{payment.payment_type} Payment</p>
                      <p className="text-xs text-slate-600">
                        {payment.payment_method} • {new Date(payment.payment_date).toLocaleDateString()}
                      </p>
                      <p className="text-xs text-slate-500">Receipt: {payment.receipt_number}</p>
                    </div>
                    <p className="font-medium text-green-600">₹{parseFloat(payment.amount).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Billing</h1>
        <p className="text-slate-600 mt-1">Manage patient bills and payments</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by patient name or admission number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Admission #
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Room
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Admission Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {filteredAdmissions.map((admission) => (
                <tr key={admission.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                    {admission.admission_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-slate-900">{admission.patients?.full_name}</div>
                      <div className="text-xs text-slate-500">{admission.patients?.patient_number}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                    {admission.rooms?.room_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                    {new Date(admission.admission_date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      admission.status === 'Admitted'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-slate-100 text-slate-800'
                    }`}>
                      {admission.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => loadAdmissionDetails(admission)}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      View Bill
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
