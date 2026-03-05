/*
  # Patient Management System Schema

  ## Overview
  Complete schema for hospital patient management including admissions, rooms, billing, and discharge.

  ## New Tables
  
  ### 1. patients
  - `id` (uuid, primary key)
  - `patient_number` (text, unique, auto-generated)
  - `full_name` (text)
  - `date_of_birth` (date)
  - `gender` (text)
  - `phone` (text)
  - `email` (text)
  - `address` (text)
  - `emergency_contact_name` (text)
  - `emergency_contact_phone` (text)
  - `blood_group` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. rooms
  - `id` (uuid, primary key)
  - `room_number` (text, unique)
  - `room_type` (text) - e.g., General, Semi-Private, Private, ICU
  - `rate_per_day` (decimal)
  - `status` (text) - Available, Occupied, Maintenance
  - `floor` (integer)
  - `description` (text)
  - `created_at` (timestamptz)

  ### 3. admissions
  - `id` (uuid, primary key)
  - `admission_number` (text, unique, auto-generated)
  - `patient_id` (uuid, foreign key)
  - `room_id` (uuid, foreign key)
  - `admission_date` (timestamptz)
  - `discharge_date` (timestamptz, nullable)
  - `diagnosis` (text)
  - `attending_doctor` (text)
  - `status` (text) - Admitted, Discharged
  - `advance_payment` (decimal)
  - `discount_percentage` (decimal)
  - `has_insurance` (boolean)
  - `insurance_company` (text)
  - `insurance_policy_number` (text)
  - `insurance_coverage_amount` (decimal)
  - `notes` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 4. bill_items
  - `id` (uuid, primary key)
  - `admission_id` (uuid, foreign key)
  - `item_name` (text)
  - `description` (text)
  - `quantity` (decimal)
  - `unit_price` (decimal)
  - `total_price` (decimal)
  - `item_category` (text) - Medicine, Procedure, Test, Consultation, Other
  - `created_at` (timestamptz)

  ### 5. payments
  - `id` (uuid, primary key)
  - `admission_id` (uuid, foreign key)
  - `payment_type` (text) - Advance, Final, Refund
  - `amount` (decimal)
  - `payment_method` (text) - Cash, Card, Insurance, UPI
  - `payment_date` (timestamptz)
  - `receipt_number` (text, unique)
  - `notes` (text)
  - `created_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Add policies for authenticated access
*/

-- Create patients table
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_number text UNIQUE NOT NULL,
  full_name text NOT NULL,
  date_of_birth date NOT NULL,
  gender text NOT NULL,
  phone text NOT NULL,
  email text,
  address text,
  emergency_contact_name text,
  emergency_contact_phone text,
  blood_group text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_number text UNIQUE NOT NULL,
  room_type text NOT NULL,
  rate_per_day decimal(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Available',
  floor integer DEFAULT 1,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Create admissions table
CREATE TABLE IF NOT EXISTS admissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_number text UNIQUE NOT NULL,
  patient_id uuid REFERENCES patients(id) ON DELETE CASCADE,
  room_id uuid REFERENCES rooms(id) ON DELETE SET NULL,
  admission_date timestamptz NOT NULL DEFAULT now(),
  discharge_date timestamptz,
  diagnosis text,
  attending_doctor text NOT NULL,
  status text NOT NULL DEFAULT 'Admitted',
  advance_payment decimal(10,2) DEFAULT 0,
  discount_percentage decimal(5,2) DEFAULT 0,
  has_insurance boolean DEFAULT false,
  insurance_company text,
  insurance_policy_number text,
  insurance_coverage_amount decimal(10,2) DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create bill_items table
CREATE TABLE IF NOT EXISTS bill_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_id uuid REFERENCES admissions(id) ON DELETE CASCADE,
  item_name text NOT NULL,
  description text,
  quantity decimal(10,2) NOT NULL DEFAULT 1,
  unit_price decimal(10,2) NOT NULL,
  total_price decimal(10,2) NOT NULL,
  item_category text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_id uuid REFERENCES admissions(id) ON DELETE CASCADE,
  payment_type text NOT NULL,
  amount decimal(10,2) NOT NULL,
  payment_method text NOT NULL,
  payment_date timestamptz DEFAULT now(),
  receipt_number text UNIQUE NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Policies for patients table
CREATE POLICY "Allow all operations on patients"
  ON patients FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies for rooms table
CREATE POLICY "Allow all operations on rooms"
  ON rooms FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies for admissions table
CREATE POLICY "Allow all operations on admissions"
  ON admissions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies for bill_items table
CREATE POLICY "Allow all operations on bill_items"
  ON bill_items FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies for payments table
CREATE POLICY "Allow all operations on payments"
  ON payments FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create function to generate patient number
CREATE OR REPLACE FUNCTION generate_patient_number()
RETURNS text AS $$
DECLARE
  next_id integer;
  patient_num text;
BEGIN
  SELECT COUNT(*) + 1 INTO next_id FROM patients;
  patient_num := 'PAT' || LPAD(next_id::text, 6, '0');
  RETURN patient_num;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate admission number
CREATE OR REPLACE FUNCTION generate_admission_number()
RETURNS text AS $$
DECLARE
  next_id integer;
  admission_num text;
BEGIN
  SELECT COUNT(*) + 1 INTO next_id FROM admissions;
  admission_num := 'ADM' || LPAD(next_id::text, 6, '0');
  RETURN admission_num;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate receipt number
CREATE OR REPLACE FUNCTION generate_receipt_number()
RETURNS text AS $$
DECLARE
  next_id integer;
  receipt_num text;
BEGIN
  SELECT COUNT(*) + 1 INTO next_id FROM payments;
  receipt_num := 'RCP' || LPAD(next_id::text, 6, '0');
  RETURN receipt_num;
END;
$$ LANGUAGE plpgsql;

-- Insert sample rooms
INSERT INTO rooms (room_number, room_type, rate_per_day, status, floor, description) VALUES
  ('101', 'General', 1500.00, 'Available', 1, 'General ward with basic amenities'),
  ('102', 'General', 1500.00, 'Available', 1, 'General ward with basic amenities'),
  ('201', 'Semi-Private', 2500.00, 'Available', 2, 'Semi-private room with 2 beds'),
  ('202', 'Semi-Private', 2500.00, 'Available', 2, 'Semi-private room with 2 beds'),
  ('301', 'Private', 4000.00, 'Available', 3, 'Private deluxe room with attached bathroom'),
  ('302', 'Private', 4000.00, 'Available', 3, 'Private deluxe room with attached bathroom'),
  ('401', 'ICU', 8000.00, 'Available', 4, 'Intensive Care Unit with advanced monitoring'),
  ('402', 'ICU', 8000.00, 'Available', 4, 'Intensive Care Unit with advanced monitoring')
ON CONFLICT (room_number) DO NOTHING;