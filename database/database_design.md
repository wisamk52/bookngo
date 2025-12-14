
# BookNGo Database Design

## 1. Entity-Relationship Model

### 1.1. Entities and Attributes

Based on the application overview and requirements, the following core entities have been identified:

*   **Users**: This entity will serve as a base for both Business Owners and Customers, containing common authentication and profile information.
    *   `user_id` (Primary Key, UUID)
    *   `email` (Unique, String)
    *   `password_hash` (String)
    *   `role` (Enum: 'business_owner', 'customer')
    *   `created_at` (Timestamp)
    *   `updated_at` (Timestamp)

*   **Business Owners**: Specific details for business owners.
    *   `business_owner_id` (Primary Key, UUID)
    *   `user_id` (Foreign Key to Users)
    *   `business_name` (String)
    *   `category_id` (Foreign Key to Categories)
    *   `location` (String, potentially JSON for coordinates or address components)
    *   `profile_image_url` (String, URL to image)
    *   `contact_info` (String, e.g., phone number, website)
    *   `description` (Text)
    *   `rating` (Decimal, e.g., 1-5)
    *   `created_at` (Timestamp)
    *   `updated_at` (Timestamp)

*   **Customers**: Specific details for customers.
    *   `customer_id` (Primary Key, UUID)
    *   `user_id` (Foreign Key to Users)
    *   `first_name` (String)
    *   `last_name` (String)
    *   `profile_image_url` (String, URL to image)
    *   `created_at` (Timestamp)
    *   `updated_at` (Timestamp)

*   **Categories**: Defines the job categories for businesses.
    *   `category_id` (Primary Key, UUID)
    *   `name` (Unique, String, e.g., 'Hair Salon', 'Massage Therapy')
    *   `description` (Text)

*   **Services**: Services offered by businesses.
    *   `service_id` (Primary Key, UUID)
    *   `business_owner_id` (Foreign Key to Business Owners)
    *   `name` (String)
    *   `description` (Text)
    *   `price` (Decimal)
    *   `duration_minutes` (Integer)
    *   `created_at` (Timestamp)
    *   `updated_at` (Timestamp)

*   **Appointments**: Represents a booking made by a customer with a business for a specific service.
    *   `appointment_id` (Primary Key, UUID)
    *   `customer_id` (Foreign Key to Customers)
    *   `service_id` (Foreign Key to Services)
    *   `business_owner_id` (Foreign Key to Business Owners)
    *   `start_time` (Timestamp)
    *   `end_time` (Timestamp)
    *   `status` (Enum: 'pending', 'confirmed', 'cancelled', 'completed')
    *   `created_at` (Timestamp)
    *   `updated_at` (Timestamp)

*   **Availability Slots**: Defines when a business is available for bookings.
    *   `availability_id` (Primary Key, UUID)
    *   `business_owner_id` (Foreign Key to Business Owners)
    *   `day_of_week` (Integer, 0=Sunday, 6=Saturday)
    *   `start_time_minutes` (Integer, minutes from midnight, e.g., 540 for 9:00 AM)
    *   `end_time_minutes` (Integer, minutes from midnight, e.g., 1020 for 5:00 PM)
    *   `is_holiday` (Boolean, indicates if this slot is a holiday/unavailable day)
    *   `date` (Date, for specific holiday/unavailable days)

*   **Notifications**: Stores notifications for users.
    *   `notification_id` (Primary Key, UUID)
    *   `user_id` (Foreign Key to Users)
    *   `message` (Text)
    *   `type` (Enum: 'booking_confirmation', 'booking_update', 'cancellation', 'promotion', etc.)
    *   `is_read` (Boolean, default false)
    *   `created_at` (Timestamp)





### 1.2. Relationships

Here are the relationships between the entities:

*   **One-to-One**: `Users` to `Business Owners` and `Users` to `Customers`.
    *   Each `User` record will have a corresponding record in either `Business Owners` or `Customers`, determined by their `role`.

*   **One-to-Many**: 
    *   `Business Owners` to `Services`: One business owner can offer multiple services.
    *   `Business Owners` to `Availability Slots`: One business owner can have multiple availability slots.
    *   `Business Owners` to `Appointments`: One business owner can have many appointments (as the service provider).
    *   `Customers` to `Appointments`: One customer can make many appointments.
    *   `Users` to `Notifications`: One user can receive many notifications.
    *   `Categories` to `Business Owners`: One category can have many business owners.

*   **Many-to-Many**: 
    *   `Services` and `Appointments`: An appointment is for a specific service. While this is modeled as a one-to-many from `Services` to `Appointments` (since each appointment is for one service), conceptually, a service can be part of many appointments over time.


## 2. Database Choice: PostgreSQL vs. MySQL

Given the requirements for a robust, scalable, and feature-rich booking application, **PostgreSQL** is the recommended choice over MySQL. Here's why:

*   **Advanced Features**: PostgreSQL offers more advanced features such as complex queries, materialized views, table inheritance, and a richer set of data types (e.g., JSONB for flexible schema, UUID for primary keys). The `location` attribute in `Business Owners` could benefit from PostGIS extension for geospatial queries, which is a strong point for PostgreSQL.
*   **Data Integrity**: PostgreSQL has a strong reputation for data integrity and adherence to SQL standards.
*   **Extensibility**: Its extensibility allows for custom data types, functions, and operators, which can be beneficial for future enhancements.
*   **Concurrency**: PostgreSQL generally handles concurrent operations more efficiently, which is crucial for a booking system with frequent reads and writes.
*   **Community and Support**: Both have strong communities, but PostgreSQL is often preferred for applications requiring high data integrity and complex data relationships.

While MySQL is a solid choice for many web applications, PostgreSQL's advanced capabilities align better with the potential complexity and future growth of a two-sided booking platform like BookNGo, especially considering features like availability checks and potential geospatial searches.





## 3. Relational Schema (PostgreSQL)

Below is the detailed relational schema for the BookNGo application, including data types and constraints.

```sql
-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users Table
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN (
        'business_owner',
        'customer'
    )),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Categories Table
CREATE TABLE categories (
    category_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Business Owners Table
CREATE TABLE business_owners (
    business_owner_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    business_name VARCHAR(255) NOT NULL,
    category_id UUID REFERENCES categories(category_id) ON DELETE SET NULL,
    location JSONB, -- For flexible storage of address/coordinates
    profile_image_url VARCHAR(255),
    contact_info VARCHAR(255),
    description TEXT,
    rating DECIMAL(2, 1) CHECK (rating >= 0.0 AND rating <= 5.0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Customers Table
CREATE TABLE customers (
    customer_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    profile_image_url VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Services Table
CREATE TABLE services (
    service_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_owner_id UUID NOT NULL REFERENCES business_owners(business_owner_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Appointments Table
CREATE TABLE appointments (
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
    UNIQUE (service_id, start_time, end_time) -- Prevent double booking for the same service at the same time
);

-- Availability Slots Table
CREATE TABLE availability_slots (
    availability_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_owner_id UUID NOT NULL REFERENCES business_owners(business_owner_id) ON DELETE CASCADE,
    day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0 = Sunday, 6 = Saturday
    start_time_minutes INTEGER NOT NULL CHECK (start_time_minutes >= 0 AND start_time_minutes < 1440), -- Minutes from midnight
    end_time_minutes INTEGER NOT NULL CHECK (end_time_minutes > start_time_minutes AND end_time_minutes <= 1440), -- Minutes from midnight
    is_holiday BOOLEAN DEFAULT FALSE,
    date DATE, -- For specific holiday/unavailable days, NULL for recurring availability
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Notifications Table
CREATE TABLE notifications (
    notification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type VARCHAR(100),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_business_owners_category_id ON business_owners(category_id);
CREATE INDEX idx_services_business_owner_id ON services(business_owner_id);
CREATE INDEX idx_appointments_customer_id ON appointments(customer_id);
CREATE INDEX idx_appointments_service_id ON appointments(service_id);
CREATE INDEX idx_appointments_business_owner_id ON appointments(business_owner_id);
CREATE INDEX idx_appointments_start_time ON appointments(start_time);
CREATE INDEX idx_availability_slots_business_owner_id ON availability_slots(business_owner_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
```




## 4. Entity-Relationship (ER) Diagram

Below is the Mermaid code for the ER diagram representing the BookNGo database schema. This diagram visually depicts the entities and their relationships, providing a clear overview of the database structure.

```mermaid
erDiagram
    USERS ||--o{ BUSINESS_OWNERS : has
    USERS ||--o{ CUSTOMERS : has
    BUSINESS_OWNERS ||--o{ SERVICES : offers
    BUSINESS_OWNERS ||--o{ AVAILABILITY_SLOTS : defines
    BUSINESS_OWNERS ||--o{ APPOINTMENTS : provides
    CUSTOMERS ||--o{ APPOINTMENTS : books
    SERVICES ||--o{ APPOINTMENTS : is_for
    USERS ||--o{ NOTIFICATIONS : receives
    CATEGORIES ||--o{ BUSINESS_OWNERS : belongs_to

    USERS {
        UUID user_id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    BUSINESS_OWNERS {
        UUID business_owner_id PK
        UUID user_id FK
        VARCHAR business_name
        UUID category_id FK
        JSONB location
        VARCHAR profile_image_url
        VARCHAR contact_info
        TEXT description
        DECIMAL rating
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    CUSTOMERS {
        UUID customer_id PK
        UUID user_id FK
        VARCHAR first_name
        VARCHAR last_name
        VARCHAR profile_image_url
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    CATEGORIES {
        UUID category_id PK
        VARCHAR name UK
        TEXT description
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    SERVICES {
        UUID service_id PK
        UUID business_owner_id FK
        VARCHAR name
        TEXT description
        DECIMAL price
        INTEGER duration_minutes
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    APPOINTMENTS {
        UUID appointment_id PK
        UUID customer_id FK
        UUID service_id FK
        UUID business_owner_id FK
        TIMESTAMP start_time
        TIMESTAMP end_time
        VARCHAR status
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    AVAILABILITY_SLOTS {
        UUID availability_id PK
        UUID business_owner_id FK
        INTEGER day_of_week
        INTEGER start_time_minutes
        INTEGER end_time_minutes
        BOOLEAN is_holiday
        DATE date
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    NOTIFICATIONS {
        UUID notification_id PK
        UUID user_id FK
        TEXT message
        VARCHAR type
        BOOLEAN is_read
        TIMESTAMP created_at
    }
```


