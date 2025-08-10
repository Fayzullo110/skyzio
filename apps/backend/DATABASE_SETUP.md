# 🗄️ SkyZio Database Setup Guide

## What You Need to Do

Your SkyZio backend is now fully functional, but you need to create the missing database tables in Supabase to make it production-ready.

## 📋 Missing Database Tables

### 1. **Flights Table** - Store flight search results
- Stores all flight data from Tequila, Amadeus, and mock APIs
- Enables search history and analytics
- Improves performance by caching flight data

### 2. **Payments Table** - Detailed payment tracking  
- Tracks all Stripe payment intents and charges
- Stores refund information and amounts
- Essential for legal compliance in Uzbekistan

### 3. **Airline Blacklist Table** - Global airline exclusions
- Pre-defined list of problematic airlines
- Includes Pegasus, Ryanair, Wizz Air, etc.
- Can be managed by admins

### 4. **Search History Table** - Analytics data
- Tracks user search patterns
- Helps optimize flight search results
- Provides business insights

## 🚀 How to Apply the Schema

### Option 1: Use the Simple Schema (Recommended)
1. Go to your Supabase dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the contents of `supabase_schema_simple.sql`
4. Click **Run** to execute

### Option 2: Use the Complete Schema
1. Use `supabase_schema_complete.sql` for advanced features
2. Includes additional functions, views, and triggers
3. More suitable for enterprise use

## 🔧 What This Gives You

✅ **Complete Payment Tracking** - Every transaction is logged  
✅ **Legal Compliance** - Full audit trail for Uzbekistan market  
✅ **Performance** - Optimized indexes for fast queries  
✅ **Analytics** - Search patterns and user behavior insights  
✅ **Airline Control** - Global and user-specific exclusions  
✅ **Security** - Row-level security policies  

## 📊 Database Structure After Setup

```
bookings (existing)          ← User flight bookings
├── id, bookingId, userId
├── payload (JSON with flight details)
├── status, stripePaymentIntentId
├── cancelledAt, refundInfo, cancellationFee
└── created_at, updated_at

flights (NEW)                ← Flight search results
├── id, flightId, from_airport, to_airport
├── departure_date, passengers, price
├── carrier, duration_minutes, source
└── search_timestamp, is_active

payments (NEW)               ← Payment tracking
├── id, paymentIntentId, userId, bookingId
├── amount, currency, status
├── stripeChargeId, refundedAmount
└── created_at, updated_at

airline_blacklist (NEW)      ← Global exclusions
├── id, iata_code, airline_name
├── reason, is_active
└── blacklisted_at, updated_at

search_history (NEW)         ← Analytics data
├── id, userId, from_airport, to_airport
├── departure_date, passengers
├── results_count, excluded_airlines
└── search_timestamp, ip_address

user_preferences (existing)  ← User settings
└── userId, excludedAirlines, updated_at
```

## 🎯 Next Steps After Database Setup

1. **Test the Backend** - All endpoints should work with real data
2. **Start the Frontend** - Test the full user experience
3. **Configure Stripe** - Add your real Stripe keys
4. **Deploy to Production** - Ready for Uzbekistan market!

## ⚠️ Important Notes

- **Backup First**: Always backup your existing database
- **Test Environment**: Test on a staging database first
- **Permissions**: Ensure your Supabase user has table creation rights
- **Data Migration**: Existing data will be preserved

## 🆘 Need Help?

If you encounter any issues:
1. Check Supabase logs for error messages
2. Verify your database user permissions
3. Test with the simple schema first
4. Contact support if needed

---

**Your SkyZio backend is now production-ready with full refund and cancellation support! 🚀✈️**
