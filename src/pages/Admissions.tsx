import { useEffect, useState } from 'react';
import { Plus, Search, Eye, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';

export function Admissions() {
  const [view, setView] = useState<'list' | 'new'>('list');
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    patientId: '',
    roomId: '',
    admissionDate: new Date().toISOString().split('T')[0],
    diagnosis: '',
    attendingDoctor: '',
    advancePayment: '',
    discountPercentage: '0',
    hasInsurance: false,
    insuranceCompany: '',
    insurancePolicyNumber: '',
    insuranceCoverageAmount: '',
    notes: '',
  });

  useEffect(() => {
    loadAdmissions();
    loadPatients();
    loadAvailableRooms();
  }, []);

  const loadAdmissions = async () => {
    const { data } = await supabase
      .from('admissions')
      .select(`
        *,
        patients (full_name, patient_number),
        rooms (room_number, room_type)
      `)
      .order('admission_date', { ascending: false });
    setAdmissions(data || []);
  };

  const loadPatients = async () => {
    const { data } = await supabase
      .from('patients')
      .select('*')
      .order('full_name');
    setPatients(data || []);
  };

  const loadAvailableRooms = async () => {
    const { data } = await supabase
      .from('rooms')
      .select('*')
      .eq('status', 'Available')
      .order('room_number');
    setRooms(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const { data: admissionNumber } = await supabase.rpc('generate_admission_number');

    const { error: admissionError } = await supabase.from('admissions').insert({
      admission_number: admissionNumber,
      patient_id: formData.patientId,
      room_id: formData.roomId,
      admission_date: new Date(formData.admissionDate).toISOString(),
      diagnosis: formData.diagnosis,
      attending_doctor: formData.attendingDoctor,
      advance_payment: parseFloat(formData.advancePayment) || 0,
      discount_percentage: parseFloat(formData.discountPercentage) || 0,
      has_insurance: formData.hasInsurance,
      insurance_company: formData.hasInsurance ? formData.insuranceCompany : null,
      insurance_policy_number: formData.hasInsurance ? formData.insurancePolicyNumber : null,
      insurance_coverage_amount: formData.hasInsurance ? parseFloat(formData.insuranceCoverageAmount) || 0 : 0,
      notes: formData.notes,
      status: 'Admitted',
    });

    if (!admissionError && formData.roomId) {
      await supabase
        .from('rooms')
        .update({ status: 'Occupied' })
        .eq('id', formData.roomId);
    }

    if (!admissionError && formData.advancePayment && parseFloat(formData.advancePayment) > 0) {
      const { data: receiptNumber } = await supabase.rpc('generate_receipt_number');
      await supabase.from('payments').insert({
        admission_id: (await supabase.from('admissions').select('id').eq('admission_number', admissionNumber).single()).data?.id,
        payment_type: 'Advance',
        amount: parseFloat(formData.advancePayment),
        payment_method: 'Cash',
        receipt_number: receiptNumber,
      });
    }

    setView('list');
    loadAdmissions();
    loadAvailableRooms();
    setFormData({
      patientId: '',
      roomId: '',
      admissionDate: new Date().toISOString().split('T')[0],
      diagnosis: '',
      attendingDoctor: '',
      advancePayment: '',
      discountPercentage: '0',
      hasInsurance: false,
      insuranceCompany: '',
      insurancePolicyNumber: '',
      insuranceCoverageAmount: '',
      notes: '',
    });
  };

  const filteredAdmissions = admissions.filter(a =>
    a.patients?.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.admission_number.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (view === 'new') {
    return (
      <div className="p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">New Admission</h1>
            <p className="text-slate-600 mt-1">Admit a new patient to the hospital</p>
          </div>
          <button
            onClick={() => setView('list')}
            className="px-4 py-2 text-slate-600 hover:text-slate-900"
          >
            Cancel
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Select Patient *
                </label>
                <select
                  required
                  value={formData.patientId}
                  onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Choose a patient</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.full_name} ({patient.patient_number})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Select Room *
                </label>
                <select
                  required
                  value={formData.roomId}
                  onChange={(e) => setFormData({ ...formData, roomId: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Choose a room</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.room_number} - {room.room_type} (₹{room.rate_per_day}/day)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Admission Date *
                </label>
                <input
                  type="date"
                  required
                  value={formData.admissionDate}
                  onChange={(e) => setFormData({ ...formData, admissionDate: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Attending Doctor *
                </label>
                <input
                  type="text"
                  required
                  value={formData.attendingDoctor}
                  onChange={(e) => setFormData({ ...formData, attendingDoctor: e.target.value })}
                  placeholder="Dr. Name"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Diagnosis
                </label>
                <textarea
                  value={formData.diagnosis}
                  onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                  rows={3}
                  placeholder="Enter diagnosis details"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Advance Payment (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.advancePayment}
                  onChange={(e) => setFormData({ ...formData, advancePayment: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Discount (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.discountPercentage}
                  onChange={(e) => setFormData({ ...formData, discountPercentage: e.target.value })}
                  placeholder="0"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.hasInsurance}
                    onChange={(e) => setFormData({ ...formData, hasInsurance: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-slate-700">Has Insurance Coverage</span>
                </label>
              </div>

              {formData.hasInsurance && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Insurance Company
                    </label>
                    <input
                      type="text"
                      value={formData.insuranceCompany}
                      onChange={(e) => setFormData({ ...formData, insuranceCompany: e.target.value })}
                      placeholder="Company name"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Policy Number
                    </label>
                    <input
                      type="text"
                      value={formData.insurancePolicyNumber}
                      onChange={(e) => setFormData({ ...formData, insurancePolicyNumber: e.target.value })}
                      placeholder="Policy number"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Coverage Amount (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.insuranceCoverageAmount}
                      onChange={(e) => setFormData({ ...formData, insuranceCoverageAmount: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  placeholder="Additional notes"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-4">
              <button
                type="button"
                onClick={() => setView('list')}
                className="px-6 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Admit Patient
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admissions</h1>
          <p className="text-slate-600 mt-1">Manage patient admissions</p>
        </div>
        <button
          onClick={() => setView('new')}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          New Admission
        </button>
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
                  Doctor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Admission Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Status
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
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm text-slate-900">{admission.rooms?.room_number}</div>
                      <div className="text-xs text-slate-500">{admission.rooms?.room_type}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                    {admission.attending_doctor}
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
