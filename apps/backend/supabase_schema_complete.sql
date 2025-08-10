-- =====================================================
-- COMPLETE SKYZIO DATABASE SCHEMA
-- Production-ready travel booking system
-- =====================================================

-- =====================================================
-- 1. CORE TABLES
-- =====================================================

-- Enhanced bookings table with full cancellation and refund support
CREATE TABLE IF NOT EXISTS bookings (
  id BIGSERIAL PRIMARY KEY,
  bookingId TEXT UNIQUE NOT NULL,
  userId TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'refunded', 'pending')),
  stripePaymentIntentId TEXT,
  cancelledAt TIMESTAMP WITH TIME ZONE,
  refundInfo JSONB,
  cancellationFee DECIMAL(5,2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Flights table for storing search results and flight data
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

-- Detailed payments tracking table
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

-- User preferences table
CREATE TABLE IF NOT EXISTS user_preferences (
  userId TEXT PRIMARY KEY,
  excludedAirlines TEXT[] NOT NULL DEFAULT '{}',
  preferredCurrency TEXT DEFAULT 'USD',
  language TEXT DEFAULT 'en',
  timezone TEXT DEFAULT 'UTC',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Global airline blacklist table
CREATE TABLE IF NOT EXISTS airline_blacklist (
  id BIGSERIAL PRIMARY KEY,
  iata_code TEXT UNIQUE NOT NULL,
  airline_name TEXT NOT NULL,
  reason TEXT, -- Why it's blacklisted
  is_active BOOLEAN DEFAULT true,
  blacklisted_by TEXT, -- Who added it
  blacklisted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Search history table for analytics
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
-- 2. INDEXES FOR PERFORMANCE
-- =====================================================

-- Bookings indexes
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(userId);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_payment_intent ON bookings(stripePaymentIntentId);

-- Flights indexes
CREATE INDEX IF NOT EXISTS idx_flights_route_date ON flights(from_airport, to_airport, departure_date);
CREATE INDEX IF NOT EXISTS idx_flights_carrier ON flights(carrier);
CREATE INDEX IF NOT EXISTS idx_flights_source ON flights(source);
CREATE INDEX IF NOT EXISTS idx_flights_active ON flights(is_active);

-- Payments indexes
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(userId);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(bookingId);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);

-- User preferences indexes
CREATE INDEX IF NOT EXISTS idx_user_preferences_excluded_airlines ON user_preferences USING GIN(excludedAirlines);

-- Airline blacklist indexes
CREATE INDEX IF NOT EXISTS idx_airline_blacklist_active ON airline_blacklist(is_active);
CREATE INDEX IF NOT EXISTS idx_airline_blacklist_iata ON airline_blacklist(iata_code);

-- Search history indexes
CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON search_history(userId);
CREATE INDEX IF NOT EXISTS idx_search_history_route_date ON search_history(from_airport, to_airport, departure_date);
CREATE INDEX IF NOT EXISTS idx_search_history_timestamp ON search_history(search_timestamp);

-- =====================================================
-- 3. FUNCTIONS FOR BUSINESS LOGIC
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to calculate cancellation fee based on time
CREATE OR REPLACE FUNCTION calculate_cancellation_fee(booking_created TIMESTAMP WITH TIME ZONE)
RETURNS DECIMAL(5,2) AS $$
DECLARE
  hours_since_creation DECIMAL;
BEGIN
  hours_since_creation := EXTRACT(EPOCH FROM (NOW() - booking_created)) / 3600;
  
  IF hours_since_creation <= 24 THEN
    RETURN 0.00;
  ELSIF hours_since_creation <= 48 THEN
    RETURN 0.10;
  ELSIF hours_since_creation <= 72 THEN
    RETURN 0.25;
  ELSE
    RETURN 0.50;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to get user's excluded airlines (personal + global)
CREATE OR REPLACE FUNCTION get_user_excluded_airlines(user_id TEXT)
RETURNS TEXT[] AS $$
DECLARE
  user_excluded TEXT[];
  global_excluded TEXT[];
BEGIN
  -- Get user's personal exclusions
  SELECT excludedAirlines INTO user_excluded 
  FROM user_preferences 
  WHERE userId = user_id;
  
  -- Get global blacklisted airlines
  SELECT ARRAY_AGG(iata_code) INTO global_excluded
  FROM airline_blacklist 
  WHERE is_active = true;
  
  -- Return combined array, removing duplicates
  RETURN ARRAY(
    SELECT DISTINCT unnest(COALESCE(user_excluded, '{}') || COALESCE(global_excluded, '{}'))
  );
END;
$$ LANGUAGE plpgsql;

-- Function to log search activity
CREATE OR REPLACE FUNCTION log_search_activity(
  p_user_id TEXT,
  p_from_airport TEXT,
  p_to_airport TEXT,
  p_departure_date DATE,
  p_passengers INTEGER,
  p_results_count INTEGER,
  p_excluded_airlines TEXT[],
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO search_history (
    userId, from_airport, to_airport, departure_date, 
    passengers, results_count, excluded_airlines, 
    ip_address, user_agent
  ) VALUES (
    p_user_id, p_from_airport, p_to_airport, p_departure_date,
    p_passengers, p_results_count, p_excluded_airlines,
    p_ip_address, p_user_agent
  );
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 4. TRIGGERS
-- =====================================================

-- Auto-update triggers for all tables
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_airline_blacklist_updated_at BEFORE UPDATE ON airline_blacklist
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE airline_blacklist ENABLE ROW LEVEL SECURITY;

-- Bookings policies
CREATE POLICY "Users can view own bookings" ON bookings
    FOR SELECT USING (auth.uid()::text = userId);

CREATE POLICY "Users can insert own bookings" ON bookings
    FOR INSERT WITH CHECK (auth.uid()::text = userId);

CREATE POLICY "Users can update own bookings" ON bookings
    FOR UPDATE USING (auth.uid()::text = userId);

-- Flights policies (readable by everyone, but only admins can modify)
CREATE POLICY "Anyone can view flights" ON flights
    FOR SELECT USING (true);

CREATE POLICY "Only admins can modify flights" ON flights
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Payments policies
CREATE POLICY "Users can view own payments" ON payments
    FOR SELECT USING (auth.uid()::text = userId);

CREATE POLICY "Users can insert own payments" ON payments
    FOR INSERT WITH CHECK (auth.uid()::text = userId);

CREATE POLICY "Users can update own payments" ON payments
    FOR UPDATE USING (auth.uid()::text = userId);

-- User preferences policies
CREATE POLICY "Users can view own preferences" ON user_preferences
    FOR SELECT USING (auth.uid()::text = userId);

CREATE POLICY "Users can insert own preferences" ON user_preferences
    FOR INSERT WITH CHECK (auth.uid()::text = userId);

CREATE POLICY "Users can update own preferences" ON user_preferences
    FOR UPDATE USING (auth.uid()::text = userId);

-- Search history policies
CREATE POLICY "Users can view own search history" ON search_history
    FOR SELECT USING (auth.uid()::text = userId OR userId IS NULL);

CREATE POLICY "Users can insert own search history" ON search_history
    FOR INSERT WITH CHECK (auth.uid()::text = userId OR userId IS NULL);

-- Airline blacklist policies (readable by everyone, only admins can modify)
CREATE POLICY "Anyone can view airline blacklist" ON airline_blacklist
    FOR SELECT USING (true);

CREATE POLICY "Only admins can modify airline blacklist" ON airline_blacklist
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- =====================================================
-- 6. INITIAL DATA
-- =====================================================

-- Insert some common low-cost airlines to blacklist by default
INSERT INTO airline_blacklist (iata_code, airline_name, reason, blacklisted_by) VALUES
  ('PC', 'Pegasus Airlines', 'Common complaints about delays and service', 'system'),
  ('FR', 'Ryanair', 'Frequent hidden fees and poor customer service', 'system'),
  ('W6', 'Wizz Air', 'High cancellation rates and poor communication', 'system'),
  ('U2', 'EasyJet', 'Frequent delays and baggage issues', 'system'),
  ('VY', 'Vueling', 'Poor customer service and frequent cancellations', 'system')
ON CONFLICT (iata_code) DO NOTHING;

-- =====================================================
-- 7. VIEWS FOR COMMON QUERIES
-- =====================================================

-- View for user's complete booking information
CREATE OR REPLACE VIEW user_bookings_complete AS
SELECT 
  b.*,
  p.amount as payment_amount,
  p.currency as payment_currency,
  p.status as payment_status,
  p.stripeChargeId,
  p.refundedAmount,
  p.refundedAt
FROM bookings b
LEFT JOIN payments p ON b.stripePaymentIntentId = p.paymentIntentId;

-- View for flight search analytics
CREATE OR REPLACE VIEW flight_search_analytics AS
SELECT 
  from_airport,
  to_airport,
  COUNT(*) as search_count,
  AVG(results_count) as avg_results,
  MIN(search_timestamp) as first_search,
  MAX(search_timestamp) as last_search
FROM search_history
GROUP BY from_airport, to_airport
ORDER BY search_count DESC;

-- =====================================================
-- 8. COMMENTS FOR DOCUMENTATION
-- =====================================================

COMMENT ON TABLE bookings IS 'Stores all user flight bookings with cancellation and refund support';
COMMENT ON TABLE flights IS 'Stores flight search results from various APIs';
COMMENT ON TABLE payments IS 'Detailed payment tracking for Stripe transactions';
COMMENT ON TABLE user_preferences IS 'User-specific settings and airline exclusions';
COMMENT ON TABLE airline_blacklist IS 'Global airline blacklist for quality control';
COMMENT ON TABLE search_history IS 'Analytics data for flight searches';

COMMENT ON FUNCTION calculate_cancellation_fee IS 'Calculates cancellation fee based on time since booking';
COMMENT ON FUNCTION get_user_excluded_airlines IS 'Returns combined user and global airline exclusions';
COMMENT ON FUNCTION log_search_activity IS 'Logs user search activity for analytics';

-- =====================================================
-- SCHEMA COMPLETE! 🚀
-- =====================================================
