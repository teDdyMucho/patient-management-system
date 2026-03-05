export interface Database {
  public: {
    Tables: {
      patients: {
        Row: {
          id: string;
          patient_number: string;
          full_name: string;
          date_of_birth: string;
          gender: string;
          phone: string;
          email: string | null;
          address: string | null;
          emergency_contact_name: string | null;
          emergency_contact_phone: string | null;
          blood_group: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          patient_number: string;
          full_name: string;
          date_of_birth: string;
          gender: string;
          phone: string;
          email?: string | null;
          address?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          blood_group?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          patient_number?: string;
          full_name?: string;
          date_of_birth?: string;
          gender?: string;
          phone?: string;
          email?: string | null;
          address?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          blood_group?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      rooms: {
        Row: {
          id: string;
          room_number: string;
          room_type: string;
          rate_per_day: number;
          status: string;
          floor: number;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_number: string;
          room_type: string;
          rate_per_day?: number;
          status?: string;
          floor?: number;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_number?: string;
          room_type?: string;
          rate_per_day?: number;
          status?: string;
          floor?: number;
          description?: string | null;
          created_at?: string;
        };
      };
      admissions: {
        Row: {
          id: string;
          admission_number: string;
          patient_id: string;
          room_id: string | null;
          admission_date: string;
          discharge_date: string | null;
          diagnosis: string | null;
          attending_doctor: string;
          status: string;
          advance_payment: number;
          discount_percentage: number;
          has_insurance: boolean;
          insurance_company: string | null;
          insurance_policy_number: string | null;
          insurance_coverage_amount: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          admission_number: string;
          patient_id: string;
          room_id?: string | null;
          admission_date?: string;
          discharge_date?: string | null;
          diagnosis?: string | null;
          attending_doctor: string;
          status?: string;
          advance_payment?: number;
          discount_percentage?: number;
          has_insurance?: boolean;
          insurance_company?: string | null;
          insurance_policy_number?: string | null;
          insurance_coverage_amount?: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          admission_number?: string;
          patient_id?: string;
          room_id?: string | null;
          admission_date?: string;
          discharge_date?: string | null;
          diagnosis?: string | null;
          attending_doctor?: string;
          status?: string;
          advance_payment?: number;
          discount_percentage?: number;
          has_insurance?: boolean;
          insurance_company?: string | null;
          insurance_policy_number?: string | null;
          insurance_coverage_amount?: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      bill_items: {
        Row: {
          id: string;
          admission_id: string;
          item_name: string;
          description: string | null;
          quantity: number;
          unit_price: number;
          total_price: number;
          item_category: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          admission_id: string;
          item_name: string;
          description?: string | null;
          quantity?: number;
          unit_price: number;
          total_price: number;
          item_category: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          admission_id?: string;
          item_name?: string;
          description?: string | null;
          quantity?: number;
          unit_price?: number;
          total_price?: number;
          item_category?: string;
          created_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          admission_id: string;
          payment_type: string;
          amount: number;
          payment_method: string;
          payment_date: string;
          receipt_number: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          admission_id: string;
          payment_type: string;
          amount: number;
          payment_method: string;
          payment_date?: string;
          receipt_number: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          admission_id?: string;
          payment_type?: string;
          amount?: number;
          payment_method?: string;
          payment_date?: string;
          receipt_number?: string;
          notes?: string | null;
          created_at?: string;
        };
      };
    };
  };
}
