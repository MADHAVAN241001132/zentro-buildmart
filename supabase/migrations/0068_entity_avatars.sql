-- Optional profile image URLs for Suppliers and Customers (nullable, backward-compatible)
ALTER TABLE public.suppliers ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS avatar_url text;
