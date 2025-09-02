-- Create enum for report status
CREATE TYPE public.report_status AS ENUM ('pending', 'processing', 'resolved');

-- Create enum for admin roles
CREATE TYPE public.admin_role AS ENUM ('admin', 'super_admin');

-- Create storage bucket for car images
INSERT INTO storage.buckets (id, name, public) VALUES ('car-images', 'car-images', true);

-- Create admin users table
CREATE TABLE public.admin_users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role admin_role NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create reports table
CREATE TABLE public.reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tracking_id TEXT UNIQUE NOT NULL DEFAULT upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  car_name TEXT NOT NULL,
  car_color TEXT NOT NULL,
  plate_number TEXT NOT NULL,
  car_image_url TEXT,
  parking_location TEXT NOT NULL,
  stolen_date DATE NOT NULL,
  additional_info TEXT,
  status report_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create report status history table
CREATE TABLE public.report_status_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  status report_status NOT NULL,
  updated_by UUID REFERENCES public.admin_users(id),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_status_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for reports (public read access for tracking)
CREATE POLICY "Allow public to insert reports" ON public.reports FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public to read reports with tracking_id" ON public.reports FOR SELECT USING (true);

-- RLS Policies for admin users
CREATE POLICY "Admin users can read all" ON public.admin_users FOR SELECT USING (true);

-- RLS Policies for report status history
CREATE POLICY "Allow read access to status history" ON public.report_status_history FOR SELECT USING (true);
CREATE POLICY "Allow insert to status history" ON public.report_status_history FOR INSERT WITH CHECK (true);

-- Storage policies for car images
CREATE POLICY "Car images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'car-images');
CREATE POLICY "Anyone can upload car images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'car-images');

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers for automatic timestamp updates
CREATE TRIGGER update_admin_users_updated_at BEFORE UPDATE ON public.admin_users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_reports_updated_at BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to create status history entry when report status changes
CREATE OR REPLACE FUNCTION public.create_status_history()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.report_status_history (report_id, status, notes)
    VALUES (NEW.id, NEW.status, 'Status updated to ' || NEW.status);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger for status history
CREATE TRIGGER create_status_history_trigger 
  AFTER UPDATE ON public.reports 
  FOR EACH ROW EXECUTE FUNCTION public.create_status_history();

-- Insert default admin user (password: admin123)
INSERT INTO public.admin_users (username, password_hash, role) 
VALUES ('admin', '$2b$10$rOz9vfZgMzIzOjZgNzVlO.VZQs2.F8ZGPpF5ZGjD.P9eLr7ZLY0Zu', 'super_admin');