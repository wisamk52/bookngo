const { Pool } = require('pg');
const env = require('../config/env');

// Database schema SQL
const createTablesSQL = `
-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('admin', 'business_owner', 'customer'));

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
    category_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Business Owners Table
CREATE TABLE IF NOT EXISTS business_owners (
    business_owner_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    business_name VARCHAR(255) NOT NULL,
    category_id UUID REFERENCES categories(category_id) ON DELETE SET NULL,
    location JSONB,
    profile_image_url VARCHAR(255),
    profile_image_storage_path VARCHAR(255),
    contact_info VARCHAR(255),
    description TEXT,
    rating DECIMAL(3, 2) CHECK (rating >= 0.0 AND rating <= 5.0),
    rating_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
    customer_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    profile_image_url VARCHAR(255),
    profile_image_storage_path VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Customer Preferences Table
CREATE TABLE IF NOT EXISTS customer_preferences (
    preference_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID UNIQUE NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    notification_preferences JSONB DEFAULT '{}'::jsonb,
    location_preferences JSONB DEFAULT '{}'::jsonb,
    payment_preferences JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Services Table
CREATE TABLE IF NOT EXISTS services (
    service_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_owner_id UUID NOT NULL REFERENCES business_owners(business_owner_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    image_url VARCHAR(255),
    image_storage_path VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE services
  ADD COLUMN IF NOT EXISTS image_url VARCHAR(255);

ALTER TABLE services
  ADD COLUMN IF NOT EXISTS image_storage_path VARCHAR(255);

ALTER TABLE business_owners
  ADD COLUMN IF NOT EXISTS profile_image_storage_path VARCHAR(255);

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS profile_image_storage_path VARCHAR(255);

-- Appointments Table
CREATE TABLE IF NOT EXISTS appointments (
    appointment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(service_id) ON DELETE CASCADE,
    business_owner_id UUID NOT NULL REFERENCES business_owners(business_owner_id) ON DELETE CASCADE,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN (
        'pending',
        'confirmed',
        'cancelled',
        'completed'
    )),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (service_id, start_time, end_time)
);

-- Availability Slots Table
CREATE TABLE IF NOT EXISTS availability_slots (
    availability_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_owner_id UUID NOT NULL REFERENCES business_owners(business_owner_id) ON DELETE CASCADE,
    day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6),
    start_time_minutes INTEGER NOT NULL CHECK (start_time_minutes >= 0 AND start_time_minutes < 1440),
    end_time_minutes INTEGER NOT NULL CHECK (end_time_minutes > start_time_minutes AND end_time_minutes <= 1440),
    is_holiday BOOLEAN DEFAULT FALSE,
    date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    notification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type VARCHAR(100),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Favorite Services Table
CREATE TABLE IF NOT EXISTS favorite_services (
    favorite_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(service_id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (customer_id, service_id)
);

-- Favorite Businesses Table
CREATE TABLE IF NOT EXISTS favorite_businesses (
    favorite_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    business_owner_id UUID NOT NULL REFERENCES business_owners(business_owner_id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (customer_id, business_owner_id)
);

-- Business Ratings Table
CREATE TABLE IF NOT EXISTS business_ratings (
    rating_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_owner_id UUID NOT NULL REFERENCES business_owners(business_owner_id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    rating NUMERIC(2, 1) NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (business_owner_id, customer_id)
);
`;

// Create indexes SQL
const createIndexesSQL = `
-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_business_owners_category_id ON business_owners(category_id);
CREATE INDEX IF NOT EXISTS idx_services_business_owner_id ON services(business_owner_id);
CREATE INDEX IF NOT EXISTS idx_appointments_customer_id ON appointments(customer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_service_id ON appointments(service_id);
CREATE INDEX IF NOT EXISTS idx_appointments_business_owner_id ON appointments(business_owner_id);
CREATE INDEX IF NOT EXISTS idx_appointments_start_time ON appointments(start_time);
CREATE INDEX IF NOT EXISTS idx_availability_slots_business_owner_id ON availability_slots(business_owner_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_availability_slots_unique
  ON availability_slots(business_owner_id, day_of_week, start_time_minutes, end_time_minutes);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_customer_preferences_customer_id ON customer_preferences(customer_id);

-- Conversations store a single thread between a customer and business owner
CREATE TABLE IF NOT EXISTS chat_conversations (
    conversation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Participants allow us to keep the schema flexible (supports future group chats)
CREATE TABLE IF NOT EXISTS chat_participants (
    conversation_id UUID NOT NULL REFERENCES chat_conversations(conversation_id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    participant_role TEXT NOT NULL CHECK (participant_role IN ('customer','business_owner')),
    joined_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (conversation_id, user_id)
);

-- Prevent duplicate 1:1 conversations – we store an ordered pair hash per conversation
CREATE UNIQUE INDEX IF NOT EXISTS ux_chat_participants_pair
    ON chat_participants (conversation_id, user_id);

-- Messages table holds the actual chat content
CREATE TABLE IF NOT EXISTS chat_messages (
    message_id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES chat_conversations(conversation_id) ON DELETE CASCADE,
    sender_id       UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    body            TEXT NOT NULL,
    message_type    TEXT NOT NULL DEFAULT 'text',
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_created
    ON chat_messages (conversation_id, created_at DESC);

-- Read receipts let each participant know which messages they've seen
CREATE TABLE IF NOT EXISTS chat_message_receipts (
    message_id UUID NOT NULL REFERENCES chat_messages(message_id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    read_at    TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (message_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_message_receipts_unread
    ON chat_message_receipts (user_id)
    WHERE read_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_favorite_services_customer_id
    ON favorite_services (customer_id);

CREATE INDEX IF NOT EXISTS idx_favorite_services_service_id
    ON favorite_services (service_id);

CREATE INDEX IF NOT EXISTS idx_favorite_businesses_customer_id
    ON favorite_businesses (customer_id);

CREATE INDEX IF NOT EXISTS idx_favorite_businesses_owner_id
    ON favorite_businesses (business_owner_id);

CREATE INDEX IF NOT EXISTS idx_business_ratings_owner_id
    ON business_ratings (business_owner_id);

CREATE INDEX IF NOT EXISTS idx_business_ratings_customer_id
    ON business_ratings (customer_id);
`;

async function setupDatabase() {
  const pool = new Pool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' } : false,
  });

  try {
    console.log('🔧 Setting up BookNGo database...');
    
    // Test connection
    await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful');

    // Create tables
    console.log('📊 Creating tables...');
    await pool.query(createTablesSQL);
    console.log('✅ Tables created successfully');

    // Create indexes
    console.log('🔍 Creating indexes...');
    await pool.query(createIndexesSQL);
    console.log('✅ Indexes created successfully');

    console.log('🎉 Database setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run setup if called directly
if (require.main === module) {
  setupDatabase();
}

module.exports = setupDatabase;
