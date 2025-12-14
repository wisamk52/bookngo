const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/env');

async function seedDatabase() {
  const pool = new Pool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' } : false,
  });

  try {
    console.log('🌱 Seeding BookNGo database with sample data...');

    // Hash password for demo users
    const hashedPassword = await bcrypt.hash('password123', 12);

    // 1. Insert Categories
    console.log('📂 Inserting categories...');
    const categories = [
      { id: uuidv4(), name: 'Hair Salon', description: 'Hair cutting, styling, and treatments' },
      { id: uuidv4(), name: 'Massage Therapy', description: 'Relaxation and therapeutic massage services' },
      { id: uuidv4(), name: 'Dental Care', description: 'Dental checkups, cleaning, and treatments' },
      { id: uuidv4(), name: 'Beauty & Spa', description: 'Facial treatments, skincare, and beauty services' },
      { id: uuidv4(), name: 'Fitness Training', description: 'Personal training and fitness coaching' },
      { id: uuidv4(), name: 'Photography', description: 'Portrait, event, and commercial photography' },
      { id: uuidv4(), name: 'Tutoring', description: 'Educational tutoring and academic support' },
      { id: uuidv4(), name: 'Home Services', description: 'Cleaning, maintenance, and repair services' }
    ];

    for (const category of categories) {
      const { rows } = await pool.query(
        `INSERT INTO categories (category_id, name, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description, updated_at = CURRENT_TIMESTAMP
         RETURNING category_id`,
        [category.id, category.name, category.description]
      );

      category.id = rows[0].category_id;
    }

    // 2. Insert Demo Users
    console.log('👥 Inserting demo users...');
    
    // Admin Users
    const adminUsers = [
      { id: uuidv4(), email: 'admin@bookngo.io', role: 'admin' }
    ];

    // Business Owner Users
    const businessOwnerUsers = [
      { id: uuidv4(), email: 'salon@example.com', role: 'business_owner' },
      { id: uuidv4(), email: 'massage@example.com', role: 'business_owner' },
      { id: uuidv4(), email: 'dental@example.com', role: 'business_owner' },
      { id: uuidv4(), email: 'spa@example.com', role: 'business_owner' },
      { id: uuidv4(), email: 'fitness@example.com', role: 'business_owner' }
    ];

    // Customer Users
    const customerUsers = [
      { id: uuidv4(), email: 'john@example.com', role: 'customer' },
      { id: uuidv4(), email: 'jane@example.com', role: 'customer' },
      { id: uuidv4(), email: 'mike@example.com', role: 'customer' },
      { id: uuidv4(), email: 'sarah@example.com', role: 'customer' }
    ];

    const allUsers = [...adminUsers, ...businessOwnerUsers, ...customerUsers];

    for (const user of allUsers) {
      const { rows } = await pool.query(
        `INSERT INTO users (user_id, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE
           SET password_hash = EXCLUDED.password_hash,
               role = EXCLUDED.role,
               updated_at = CURRENT_TIMESTAMP
         RETURNING user_id`,
        [user.id, user.email, hashedPassword, user.role]
      );

      user.id = rows[0].user_id;
    }

    // 3. Insert Business Owners
    console.log('🏢 Inserting business owners...');
    const businessOwners = [
      {
        id: uuidv4(),
        user_id: businessOwnerUsers[0].id,
        business_name: 'Elegant Hair Studio',
        category_id: categories[0].id,
        location: JSON.stringify({ address: '123 Main St, Downtown', lat: 40.7128, lng: -74.0060 }),
        contact_info: '+1-555-0101',
        description: 'Premium hair salon offering cutting-edge styles and treatments',
        rating: 4.8
      },
      {
        id: uuidv4(),
        user_id: businessOwnerUsers[1].id,
        business_name: 'Zen Massage Center',
        category_id: categories[1].id,
        location: JSON.stringify({ address: '456 Wellness Ave, Uptown', lat: 40.7589, lng: -73.9851 }),
        contact_info: '+1-555-0102',
        description: 'Relaxing massage therapy for stress relief and wellness',
        rating: 4.9
      },
      {
        id: uuidv4(),
        user_id: businessOwnerUsers[2].id,
        business_name: 'Bright Smile Dental',
        category_id: categories[2].id,
        location: JSON.stringify({ address: '789 Health Blvd, Midtown', lat: 40.7505, lng: -73.9934 }),
        contact_info: '+1-555-0103',
        description: 'Comprehensive dental care with modern technology',
        rating: 4.7
      },
      {
        id: uuidv4(),
        user_id: businessOwnerUsers[3].id,
        business_name: 'Glow Beauty Spa',
        category_id: categories[3].id,
        location: JSON.stringify({ address: '321 Beauty Lane, Fashion District', lat: 40.7549, lng: -73.9840 }),
        contact_info: '+1-555-0104',
        description: 'Luxury spa treatments and skincare services',
        rating: 4.6
      },
      {
        id: uuidv4(),
        user_id: businessOwnerUsers[4].id,
        business_name: 'FitLife Personal Training',
        category_id: categories[4].id,
        location: JSON.stringify({ address: '654 Fitness St, Sports Complex', lat: 40.7282, lng: -73.9942 }),
        contact_info: '+1-555-0105',
        description: 'Personalized fitness training and nutrition coaching',
        rating: 4.9
      }
    ];

    for (const businessOwner of businessOwners) {
      const { rows } = await pool.query(
        `INSERT INTO business_owners (business_owner_id, user_id, business_name, category_id, location, contact_info, description, rating)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (user_id) DO UPDATE
           SET business_name = EXCLUDED.business_name,
               category_id = EXCLUDED.category_id,
               location = EXCLUDED.location,
               contact_info = EXCLUDED.contact_info,
               description = EXCLUDED.description,
               rating = EXCLUDED.rating,
               updated_at = CURRENT_TIMESTAMP
         RETURNING business_owner_id`,
        [businessOwner.id, businessOwner.user_id, businessOwner.business_name, businessOwner.category_id,
         businessOwner.location, businessOwner.contact_info, businessOwner.description, businessOwner.rating]
      );

      businessOwner.id = rows[0].business_owner_id;
    }

    // 4. Insert Customers
    console.log('👤 Inserting customers...');
    const customers = [
      {
        id: uuidv4(),
        user_id: customerUsers[0].id,
        first_name: 'John',
        last_name: 'Doe'
      },
      {
        id: uuidv4(),
        user_id: customerUsers[1].id,
        first_name: 'Jane',
        last_name: 'Smith'
      },
      {
        id: uuidv4(),
        user_id: customerUsers[2].id,
        first_name: 'Mike',
        last_name: 'Johnson'
      },
      {
        id: uuidv4(),
        user_id: customerUsers[3].id,
        first_name: 'Sarah',
        last_name: 'Williams'
      }
    ];

    for (const customer of customers) {
      const { rows } = await pool.query(
        `INSERT INTO customers (customer_id, user_id, first_name, last_name)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id) DO UPDATE
           SET first_name = EXCLUDED.first_name,
               last_name = EXCLUDED.last_name,
               updated_at = CURRENT_TIMESTAMP
         RETURNING customer_id`,
        [customer.id, customer.user_id, customer.first_name, customer.last_name]
      );

      customer.id = rows[0].customer_id;
    }

    console.log('⚙️ Ensuring customer preferences...');
    for (const customer of customers) {
      await pool.query(
        `INSERT INTO customer_preferences (customer_id)
         VALUES ($1)
         ON CONFLICT (customer_id) DO NOTHING`,
        [customer.id]
      );
    }

    // 5. Insert Services
    console.log('🛍️ Inserting services...');
    const services = [
      // Hair Salon Services
      { id: uuidv4(), business_owner_id: businessOwners[0].id, name: 'Haircut & Style', description: 'Professional haircut with styling', price: 65.00, duration_minutes: 60, image_url: 'https://images.unsplash.com/photo-1504593811423-6dd665756598?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      { id: uuidv4(), business_owner_id: businessOwners[0].id, name: 'Hair Color', description: 'Full hair coloring service', price: 120.00, duration_minutes: 120, image_url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      { id: uuidv4(), business_owner_id: businessOwners[0].id, name: 'Hair Treatment', description: 'Deep conditioning treatment', price: 45.00, duration_minutes: 45, image_url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      
      // Massage Services
      { id: uuidv4(), business_owner_id: businessOwners[1].id, name: 'Swedish Massage', description: 'Relaxing full-body massage', price: 90.00, duration_minutes: 60, image_url: 'https://images.unsplash.com/photo-1556228578-632531db7ed3?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      { id: uuidv4(), business_owner_id: businessOwners[1].id, name: 'Deep Tissue Massage', description: 'Therapeutic deep tissue massage', price: 110.00, duration_minutes: 75, image_url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      { id: uuidv4(), business_owner_id: businessOwners[1].id, name: 'Hot Stone Massage', description: 'Massage with heated stones', price: 130.00, duration_minutes: 90, image_url: 'https://images.unsplash.com/photo-1505577058444-a3dab90d4253?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      
      // Dental Services
      { id: uuidv4(), business_owner_id: businessOwners[2].id, name: 'Dental Cleaning', description: 'Professional teeth cleaning', price: 85.00, duration_minutes: 45, image_url: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267f5?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      { id: uuidv4(), business_owner_id: businessOwners[2].id, name: 'Dental Checkup', description: 'Comprehensive dental examination', price: 120.00, duration_minutes: 30, image_url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      { id: uuidv4(), business_owner_id: businessOwners[2].id, name: 'Teeth Whitening', description: 'Professional teeth whitening', price: 200.00, duration_minutes: 60, image_url: 'https://images.unsplash.com/photo-1588774069267-1b09c1c6b71d?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      
      // Spa Services
      { id: uuidv4(), business_owner_id: businessOwners[3].id, name: 'Facial Treatment', description: 'Rejuvenating facial treatment', price: 75.00, duration_minutes: 60, image_url: 'https://images.unsplash.com/photo-1522336572468-97b06e8ef143?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      { id: uuidv4(), business_owner_id: businessOwners[3].id, name: 'Body Wrap', description: 'Detoxifying body wrap', price: 95.00, duration_minutes: 75, image_url: 'https://images.unsplash.com/photo-1527776838093-6d5240b04d50?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      
      // Fitness Services
      { id: uuidv4(), business_owner_id: businessOwners[4].id, name: 'Personal Training Session', description: 'One-on-one fitness training', price: 80.00, duration_minutes: 60, image_url: 'https://images.unsplash.com/photo-1517832207067-4db24a2ae47c?auto=format&fit=crop&w=600&q=80', image_storage_path: null },
      { id: uuidv4(), business_owner_id: businessOwners[4].id, name: 'Nutrition Consultation', description: 'Personalized nutrition planning', price: 60.00, duration_minutes: 45, image_url: 'https://images.unsplash.com/photo-1478144592103-25e218a04891?auto=format&fit=crop&w=600&q=80', image_storage_path: null }
    ];

    for (const service of services) {
      await pool.query(
        'INSERT INTO services (service_id, business_owner_id, name, description, price, duration_minutes, image_url, image_storage_path) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [service.id, service.business_owner_id, service.name, service.description, service.price, service.duration_minutes, service.image_url, service.image_storage_path]
      );
    }

    // 6. Insert Availability Slots
    console.log('📅 Inserting availability slots...');
    for (const businessOwner of businessOwners) {
      // Monday to Friday: 9 AM to 5 PM
      for (let day = 1; day <= 5; day++) {
        await pool.query(
          `INSERT INTO availability_slots (business_owner_id, day_of_week, start_time_minutes, end_time_minutes)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (business_owner_id, day_of_week, start_time_minutes, end_time_minutes) DO NOTHING`,
          [businessOwner.id, day, 540, 1020] // 9 AM (540 minutes) to 5 PM (1020 minutes)
        );
      }
      
      // Saturday: 10 AM to 3 PM
      await pool.query(
        `INSERT INTO availability_slots (business_owner_id, day_of_week, start_time_minutes, end_time_minutes)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (business_owner_id, day_of_week, start_time_minutes, end_time_minutes) DO NOTHING`,
        [businessOwner.id, 6, 600, 900] // 10 AM to 3 PM
      );
    }

    // 7. Insert Sample Appointments
    console.log('📋 Inserting sample appointments...');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);

    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    nextWeek.setHours(14, 0, 0, 0);

    const sampleAppointments = [
      {
        id: uuidv4(),
        customer_id: customers[0].id,
        service_id: services[0].id,
        business_owner_id: businessOwners[0].id,
        start_time: tomorrow.toISOString(),
        end_time: new Date(tomorrow.getTime() + 60 * 60000).toISOString(),
        status: 'confirmed'
      },
      {
        id: uuidv4(),
        customer_id: customers[1].id,
        service_id: services[3].id,
        business_owner_id: businessOwners[1].id,
        start_time: nextWeek.toISOString(),
        end_time: new Date(nextWeek.getTime() + 60 * 60000).toISOString(),
        status: 'pending'
      }
    ];

    for (const appointment of sampleAppointments) {
      await pool.query(
        'INSERT INTO appointments (appointment_id, customer_id, service_id, business_owner_id, start_time, end_time, status) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [appointment.id, appointment.customer_id, appointment.service_id, appointment.business_owner_id, 
         appointment.start_time, appointment.end_time, appointment.status]
      );
    }

    // 8. Insert Sample Notifications
    console.log('🔔 Inserting sample notifications...');
    const notifications = [
      {
        id: uuidv4(),
        user_id: customerUsers[0].id,
        message: 'Your appointment for Haircut & Style has been confirmed for tomorrow at 10:00 AM.',
        type: 'booking_confirmation'
      },
      {
        id: uuidv4(),
        user_id: businessOwnerUsers[0].id,
        message: 'New booking received for Haircut & Style from John Doe.',
        type: 'new_booking'
      }
    ];

    for (const notification of notifications) {
      await pool.query(
        'INSERT INTO notifications (notification_id, user_id, message, type) VALUES ($1, $2, $3, $4)',
        [notification.id, notification.user_id, notification.message, notification.type]
      );
    }

    console.log('🎉 Database seeding completed successfully!');
    console.log('');
    console.log('📋 Demo Accounts Created:');
    console.log('');
    console.log('🛡️  Admins:');
    console.log('  • admin@bookngo.io');
    console.log('');
    console.log('🏢 Business Owners:');
    console.log('  • salon@example.com (Elegant Hair Studio)');
    console.log('  • massage@example.com (Zen Massage Center)');
    console.log('  • dental@example.com (Bright Smile Dental)');
    console.log('  • spa@example.com (Glow Beauty Spa)');
    console.log('  • fitness@example.com (FitLife Personal Training)');
    console.log('');
    console.log('👤 Customers:');
    console.log('  • john@example.com (John Doe)');
    console.log('  • jane@example.com (Jane Smith)');
    console.log('  • mike@example.com (Mike Johnson)');
    console.log('  • sarah@example.com (Sarah Williams)');
    console.log('');
    console.log('🔑 All accounts use password: password123');

  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run seeding if called directly
if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
