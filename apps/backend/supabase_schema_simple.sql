-- =====================================================
-- SKYZIO ESSENTIAL MISSING TABLES
-- Add these to your existing Supabase database
-- =====================================================

-- 1. FLIGHTS TABLE - Store flight search results
CREATE TABLE IF NOT EXISTS flights (
  id BIGSERIAL PRIMARY KEY,
  flightId TEXT UNIQUE NOT NULL,
  from_airport TEXT NOT NULL,
  to_airport TEXT NOT NULL,
  departure_date DATE NOT NULL,
  passengers INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  currency TEXT NOT NULL,
  carrier TEXT NOT NULL,
  duration_minutes INTEGER,
  source TEXT NOT NULL CHECK (source IN ('tequila', 'amadeus', 'mock')),
  search_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true
);

-- 2. PAYMENTS TABLE - Detailed payment tracking
CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  paymentIntentId TEXT UNIQUE NOT NULL,
  userId TEXT NOT NULL,
  bookingId TEXT REFERENCES bookings(bookingId),
  amount INTEGER NOT NULL, -- Amount in cents
  currency TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
  stripeChargeId TEXT,
  refundedAmount INTEGER DEFAULT 0,
  refundedAt TIMESTAMP WITH TIME ZONE,
  failureReason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. AIRLINE BLACKLIST TABLE - Global airline exclusions
CREATE TABLE IF NOT EXISTS airline_blacklist (
  id BIGSERIAL PRIMARY KEY,
  iata_code TEXT UNIQUE NOT NULL,
  airline_name TEXT NOT NULL,
  reason TEXT,
  is_active BOOLEAN DEFAULT true,
  blacklisted_by TEXT DEFAULT 'system',
  blacklisted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. SEARCH HISTORY TABLE - Analytics data
CREATE TABLE IF NOT EXISTS search_history (
  id BIGSERIAL PRIMARY KEY,
  userId TEXT, -- Can be null for anonymous searches
  from_airport TEXT NOT NULL,
  to_airport TEXT NOT NULL,
  departure_date DATE NOT NULL,
  passengers INTEGER NOT NULL,
  results_count INTEGER DEFAULT 0,
  excluded_airlines TEXT[],
  search_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT
);

-- =====================================================
-- ESSENTIAL INDEXES
-- =====================================================

-- Flights indexes
CREATE INDEX IF NOT EXISTS idx_flights_route_date ON flights(from_airport, to_airport, departure_date);
CREATE INDEX IF NOT EXISTS idx_flights_carrier ON flights(carrier);
CREATE INDEX IF NOT EXISTS idx_flights_source ON flights(source);

-- Payments indexes
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(userId);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(bookingId);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- Airline blacklist indexes
CREATE INDEX IF NOT EXISTS idx_airline_blacklist_active ON airline_blacklist(is_active);

-- Search history indexes
CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON search_history(userId);
CREATE INDEX IF NOT EXISTS idx_search_history_route_date ON search_history(from_airport, to_airport, departure_date);

-- =====================================================
-- INITIAL DATA
-- =====================================================

-- Add common low-cost airlines to blacklist
INSERT INTO airline_blacklist (iata_code, airline_name, reason) VALUES
  ('PC', 'Pegasus Airlines', 'Common complaints about delays and service'),
  ('FR', 'Ryanair', 'Frequent hidden fees and poor customer service'),
  ('W6', 'Wizz Air', 'High cancellation rates and poor communication'),
  ('U2', 'EasyJet', 'Frequent delays and baggage issues'),
  ('VY', 'Vueling', 'Poor customer service and frequent cancellations')
ON CONFLICT (iata_code) DO NOTHING;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE airline_blacklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;

-- Flights: Anyone can view, only admins can modify
CREATE POLICY "Anyone can view flights" ON flights FOR SELECT USING (true);
CREATE POLICY "Only admins can modify flights" ON flights FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Payments: Users can only see their own
CREATE POLICY "Users can view own payments" ON payments FOR SELECT USING (auth.uid()::text = userId);
CREATE POLICY "Users can insert own payments" ON payments FOR INSERT WITH CHECK (auth.uid()::text = userId);
CREATE POLICY "Users can update own payments" ON payments FOR UPDATE USING (auth.uid()::text = userId);

-- Airline blacklist: Anyone can view, only admins can modify
CREATE POLICY "Anyone can view airline blacklist" ON airline_blacklist FOR SELECT USING (true);
CREATE POLICY "Only admins can modify airline blacklist" ON airline_blacklist FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Search history: Users can see their own or anonymous searches
CREATE POLICY "Users can view own search history" ON search_history FOR SELECT USING (auth.uid()::text = userId OR userId IS NULL);
CREATE POLICY "Users can insert own search history" ON search_history FOR INSERT WITH CHECK (auth.uid()::text = userId OR userId IS NULL);

-- =====================================================
-- READY TO USE! 🚀
-- =====================================================
