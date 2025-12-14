# BookNGo API Documentation

**Version**: 1.0  
**Base URL**: `https://api.yourdomain.com`  
**Author**: Manus AI

## Table of Contents

1. [Introduction](#introduction)
2. [Authentication](#authentication)
3. [Error Handling](#error-handling)
4. [Rate Limiting](#rate-limiting)
5. [Authentication Endpoints](#authentication-endpoints)
6. [User Management](#user-management)
7. [Business Owner Endpoints](#business-owner-endpoints)
8. [Customer Endpoints](#customer-endpoints)
9. [Service Management](#service-management)
10. [Appointment Management](#appointment-management)
11. [Search and Discovery](#search-and-discovery)
12. [Categories](#categories)
13. [Notifications](#notifications)
14. [System Endpoints](#system-endpoints)

## Introduction

The BookNGo API is a RESTful web service that powers the BookNGo mobile application. It provides endpoints for user authentication, service management, appointment booking, and business operations. The API is designed to support both business owners who offer services and customers who book those services.

### API Conventions

- All API endpoints return JSON responses
- Timestamps are in ISO 8601 format (UTC)
- All requests must include appropriate headers
- POST and PUT requests require `Content-Type: application/json`
- Authentication is required for most endpoints

### Base Response Format

All API responses follow a consistent format:

```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

Error responses include additional error information:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {},
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Authentication

The BookNGo API uses JWT (JSON Web Tokens) for authentication. After successful login, clients receive an access token and a refresh token.

### Authentication Headers

Include the access token in the Authorization header for authenticated requests:

```
Authorization: Bearer <access_token>
```

### Token Refresh

Access tokens expire after 24 hours. Use the refresh token to obtain a new access token without requiring the user to log in again.

## Error Handling

The API uses standard HTTP status codes to indicate the success or failure of requests:

- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request parameters
- `401 Unauthorized` - Authentication required or invalid
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource conflict (e.g., duplicate email)
- `422 Unprocessable Entity` - Validation errors
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error

### Error Response Format

```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": {
    "field": "email",
    "message": "Invalid email format"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Authentication endpoints**: 5 requests per 15 minutes per IP
- **General API endpoints**: 100 requests per 15 minutes per user
- **Search endpoints**: 50 requests per 15 minutes per user

Rate limit headers are included in responses:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642248600
```

## Authentication Endpoints

### Register User

Create a new user account.

**Endpoint**: `POST /api/auth/register`

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "role": "customer",
  "first_name": "John",
  "last_name": "Doe"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user": {
      "user_id": "uuid",
      "email": "user@example.com",
      "role": "customer",
      "first_name": "John",
      "last_name": "Doe",
      "created_at": "2024-01-15T10:30:00.000Z"
    },
    "tokens": {
      "access_token": "jwt_access_token",
      "refresh_token": "jwt_refresh_token",
      "expires_in": 86400
    }
  },
  "message": "User registered successfully"
}
```

**Validation Rules**:
- `email`: Required, valid email format, unique
- `password`: Required, minimum 8 characters
- `role`: Required, must be "customer" or "business_owner"
- `first_name`: Required, 2-50 characters
- `last_name`: Required, 2-50 characters

### Login User

Authenticate a user and receive access tokens.

**Endpoint**: `POST /api/auth/login`

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user": {
      "user_id": "uuid",
      "email": "user@example.com",
      "role": "customer",
      "first_name": "John",
      "last_name": "Doe"
    },
    "tokens": {
      "access_token": "jwt_access_token",
      "refresh_token": "jwt_refresh_token",
      "expires_in": 86400
    }
  },
  "message": "Login successful"
}
```

### Refresh Token

Obtain a new access token using a refresh token.

**Endpoint**: `POST /api/auth/refresh`

**Request Body**:
```json
{
  "refresh_token": "jwt_refresh_token"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "access_token": "new_jwt_access_token",
    "expires_in": 86400
  },
  "message": "Token refreshed successfully"
}
```

### Logout

Invalidate the current access token.

**Endpoint**: `POST /api/auth/logout`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### Get Current User Profile

Retrieve the authenticated user's profile information.

**Endpoint**: `GET /api/auth/profile`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "user_id": "uuid",
    "email": "user@example.com",
    "role": "customer",
    "first_name": "John",
    "last_name": "Doe",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

## User Management

### Update User Profile

Update the authenticated user's profile information.

**Endpoint**: `PUT /api/auth/profile`

**Headers**: `Authorization: Bearer <access_token>`

**Request Body**:
```json
{
  "first_name": "John",
  "last_name": "Smith"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "user_id": "uuid",
    "email": "user@example.com",
    "role": "customer",
    "first_name": "John",
    "last_name": "Smith",
    "updated_at": "2024-01-15T10:35:00.000Z"
  },
  "message": "Profile updated successfully"
}
```

### Change Password

Change the authenticated user's password.

**Endpoint**: `PUT /api/auth/change-password`

**Headers**: `Authorization: Bearer <access_token>`

**Request Body**:
```json
{
  "current_password": "oldPassword123",
  "new_password": "newSecurePassword456"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

## Business Owner Endpoints

### Get Business Owner Dashboard

Retrieve dashboard data for business owners including statistics and recent activity.

**Endpoint**: `GET /api/business-owners/dashboard`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "statistics": {
      "total_appointments": 150,
      "upcoming_appointments": 12,
      "today_appointments": 5,
      "completed_today": 3,
      "total_services": 8,
      "active_services": 7,
      "today_revenue": 450.00,
      "month_revenue": 12500.00
    },
    "upcoming_appointments": [
      {
        "appointment_id": "uuid",
        "customer_name": "Jane Doe",
        "service_name": "Hair Cut",
        "start_time": "2024-01-15T14:00:00.000Z",
        "end_time": "2024-01-15T15:00:00.000Z",
        "status": "confirmed",
        "price": 50.00
      }
    ],
    "recent_bookings": [
      {
        "appointment_id": "uuid",
        "customer_name": "John Smith",
        "service_name": "Beard Trim",
        "start_time": "2024-01-15T10:00:00.000Z",
        "status": "completed",
        "price": 25.00
      }
    ]
  }
}
```

### Get Business Owner Profile

Retrieve the business owner's profile and business information.

**Endpoint**: `GET /api/business-owners/profile`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "business_owner_id": "uuid",
    "user_id": "uuid",
    "business_name": "John's Barbershop",
    "description": "Professional barbershop services",
    "category_id": "uuid",
    "category_name": "Beauty & Personal Care",
    "contact_info": "+1234567890",
    "location": {
      "address": "123 Main St, City, State 12345",
      "latitude": 40.7128,
      "longitude": -74.0060
    },
    "business_hours": {
      "monday": { "open": "09:00", "close": "18:00" },
      "tuesday": { "open": "09:00", "close": "18:00" },
      "wednesday": { "open": "09:00", "close": "18:00" },
      "thursday": { "open": "09:00", "close": "18:00" },
      "friday": { "open": "09:00", "close": "18:00" },
      "saturday": { "open": "10:00", "close": "16:00" },
      "sunday": { "closed": true }
    },
    "created_at": "2024-01-01T00:00:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

### Update Business Owner Profile

Update business information and settings.

**Endpoint**: `PUT /api/business-owners/profile`

**Headers**: `Authorization: Bearer <access_token>`

**Request Body**:
```json
{
  "business_name": "John's Premium Barbershop",
  "description": "Premium barbershop services with modern techniques",
  "contact_info": "+1234567890",
  "location": {
    "address": "123 Main St, City, State 12345",
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "business_hours": {
    "monday": { "open": "09:00", "close": "18:00" },
    "tuesday": { "open": "09:00", "close": "18:00" },
    "wednesday": { "open": "09:00", "close": "18:00" },
    "thursday": { "open": "09:00", "close": "18:00" },
    "friday": { "open": "09:00", "close": "18:00" },
    "saturday": { "open": "10:00", "close": "16:00" },
    "sunday": { "closed": true }
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "business_owner_id": "uuid",
    "business_name": "John's Premium Barbershop",
    "description": "Premium barbershop services with modern techniques",
    "updated_at": "2024-01-15T10:35:00.000Z"
  },
  "message": "Business profile updated successfully"
}
```

### Get Business Owner Appointments

Retrieve appointments for the business owner with filtering options.

**Endpoint**: `GET /api/business-owners/appointments`

**Headers**: `Authorization: Bearer <access_token>`

**Query Parameters**:
- `status` (optional): Filter by appointment status (pending, confirmed, completed, cancelled)
- `date` (optional): Filter by specific date (YYYY-MM-DD)
- `start_date` (optional): Filter appointments from this date
- `end_date` (optional): Filter appointments until this date
- `limit` (optional): Number of results per page (default: 20)
- `offset` (optional): Number of results to skip (default: 0)

**Response**:
```json
{
  "success": true,
  "data": {
    "appointments": [
      {
        "appointment_id": "uuid",
        "customer_id": "uuid",
        "customer_name": "Jane Doe",
        "customer_email": "jane@example.com",
        "service_id": "uuid",
        "service_name": "Hair Cut",
        "start_time": "2024-01-15T14:00:00.000Z",
        "end_time": "2024-01-15T15:00:00.000Z",
        "status": "confirmed",
        "price": 50.00,
        "created_at": "2024-01-14T10:00:00.000Z"
      }
    ],
    "pagination": {
      "total": 150,
      "limit": 20,
      "offset": 0,
      "has_more": true
    }
  }
}
```

### Update Appointment Status

Update the status of an appointment.

**Endpoint**: `PUT /api/business-owners/appointments/:appointment_id/status`

**Headers**: `Authorization: Bearer <access_token>`

**Request Body**:
```json
{
  "status": "completed",
  "notes": "Service completed successfully"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "appointment_id": "uuid",
    "status": "completed",
    "updated_at": "2024-01-15T15:00:00.000Z"
  },
  "message": "Appointment status updated successfully"
}
```

## Customer Endpoints

### Get Customer Dashboard

Retrieve dashboard data for customers including upcoming appointments and statistics.

**Endpoint**: `GET /api/customers/dashboard`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "statistics": {
      "total_appointments": 25,
      "upcoming_appointments": 2,
      "completed_appointments": 20,
      "cancelled_appointments": 3,
      "total_spent": 1250.00,
      "favorite_services": 5
    },
    "upcoming_appointments": [
      {
        "appointment_id": "uuid",
        "business_name": "John's Barbershop",
        "service_name": "Hair Cut",
        "start_time": "2024-01-16T14:00:00.000Z",
        "end_time": "2024-01-16T15:00:00.000Z",
        "status": "confirmed",
        "price": 50.00,
        "location": {
          "address": "123 Main St, City, State 12345"
        }
      }
    ],
    "recent_appointments": [
      {
        "appointment_id": "uuid",
        "business_name": "Jane's Salon",
        "service_name": "Manicure",
        "start_time": "2024-01-14T11:00:00.000Z",
        "status": "completed",
        "price": 35.00
      }
    ]
  }
}
```

### Get Customer Appointments

Retrieve the customer's appointments with filtering options.

**Endpoint**: `GET /api/customers/appointments`

**Headers**: `Authorization: Bearer <access_token>`

**Query Parameters**:
- `status` (optional): Filter by appointment status
- `future_only` (optional): Only return future appointments (true/false)
- `limit` (optional): Number of results per page (default: 20)
- `offset` (optional): Number of results to skip (default: 0)

**Response**:
```json
{
  "success": true,
  "data": {
    "appointments": [
      {
        "appointment_id": "uuid",
        "business_owner_id": "uuid",
        "business_name": "John's Barbershop",
        "service_id": "uuid",
        "service_name": "Hair Cut",
        "start_time": "2024-01-16T14:00:00.000Z",
        "end_time": "2024-01-16T15:00:00.000Z",
        "status": "confirmed",
        "price": 50.00,
        "location": {
          "address": "123 Main St, City, State 12345",
          "latitude": 40.7128,
          "longitude": -74.0060
        },
        "contact_info": "+1234567890",
        "created_at": "2024-01-15T10:00:00.000Z"
      }
    ],
    "pagination": {
      "total": 25,
      "limit": 20,
      "offset": 0,
      "has_more": true
    }
  }
}
```

### Cancel Appointment

Cancel a customer's appointment.

**Endpoint**: `PUT /api/customers/appointments/:appointment_id/cancel`

**Headers**: `Authorization: Bearer <access_token>`

**Request Body**:
```json
{
  "reason": "Schedule conflict"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "appointment_id": "uuid",
    "status": "cancelled",
    "cancelled_at": "2024-01-15T10:30:00.000Z"
  },
  "message": "Appointment cancelled successfully"
}
```

## Service Management

### Get Services

Retrieve services for a business owner.

**Endpoint**: `GET /api/services/my-services`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "services": [
      {
        "service_id": "uuid",
        "name": "Hair Cut",
        "description": "Professional hair cutting service",
        "price": 50.00,
        "duration_minutes": 60,
        "category_id": "uuid",
        "category_name": "Beauty & Personal Care",
        "is_active": true,
        "created_at": "2024-01-01T00:00:00.000Z",
        "updated_at": "2024-01-15T10:30:00.000Z"
      }
    ]
  }
}
```

### Create Service

Create a new service.

**Endpoint**: `POST /api/services`

**Headers**: `Authorization: Bearer <access_token>`

**Request Body**:
```json
{
  "name": "Beard Trim",
  "description": "Professional beard trimming and styling",
  "price": 25.00,
  "duration_minutes": 30,
  "category_id": "uuid",
  "is_active": true
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "service_id": "uuid",
    "name": "Beard Trim",
    "description": "Professional beard trimming and styling",
    "price": 25.00,
    "duration_minutes": 30,
    "category_id": "uuid",
    "is_active": true,
    "created_at": "2024-01-15T10:30:00.000Z"
  },
  "message": "Service created successfully"
}
```

### Update Service

Update an existing service.

**Endpoint**: `PUT /api/services/:service_id`

**Headers**: `Authorization: Bearer <access_token>`

**Request Body**:
```json
{
  "name": "Premium Beard Trim",
  "description": "Premium beard trimming and styling with hot towel",
  "price": 35.00,
  "duration_minutes": 45,
  "is_active": true
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "service_id": "uuid",
    "name": "Premium Beard Trim",
    "description": "Premium beard trimming and styling with hot towel",
    "price": 35.00,
    "duration_minutes": 45,
    "is_active": true,
    "updated_at": "2024-01-15T10:35:00.000Z"
  },
  "message": "Service updated successfully"
}
```

### Delete Service

Delete a service (only if no future appointments exist).

**Endpoint**: `DELETE /api/services/:service_id`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "message": "Service deleted successfully"
}
```

## Appointment Management

### Create Appointment

Book a new appointment.

**Endpoint**: `POST /api/appointments`

**Headers**: `Authorization: Bearer <access_token>`

**Request Body**:
```json
{
  "service_id": "uuid",
  "start_time": "2024-01-16T14:00:00.000Z",
  "end_time": "2024-01-16T15:00:00.000Z",
  "notes": "First time customer"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "appointment_id": "uuid",
    "customer_id": "uuid",
    "service_id": "uuid",
    "business_owner_id": "uuid",
    "start_time": "2024-01-16T14:00:00.000Z",
    "end_time": "2024-01-16T15:00:00.000Z",
    "status": "pending",
    "price": 50.00,
    "notes": "First time customer",
    "created_at": "2024-01-15T10:30:00.000Z"
  },
  "message": "Appointment booked successfully"
}
```

### Get Available Time Slots

Get available time slots for a service on a specific date.

**Endpoint**: `GET /api/appointments/services/:service_id/available-slots`

**Headers**: `Authorization: Bearer <access_token>`

**Query Parameters**:
- `date` (required): Date in YYYY-MM-DD format

**Response**:
```json
{
  "success": true,
  "data": {
    "date": "2024-01-16",
    "service_id": "uuid",
    "service_name": "Hair Cut",
    "duration_minutes": 60,
    "available_slots": [
      {
        "start_time": "2024-01-16T09:00:00.000Z",
        "end_time": "2024-01-16T10:00:00.000Z"
      },
      {
        "start_time": "2024-01-16T10:00:00.000Z",
        "end_time": "2024-01-16T11:00:00.000Z"
      },
      {
        "start_time": "2024-01-16T14:00:00.000Z",
        "end_time": "2024-01-16T15:00:00.000Z"
      }
    ]
  }
}
```

## Search and Discovery

### Search Services

Search for services with various filters.

**Endpoint**: `GET /api/services/search`

**Query Parameters**:
- `search` (optional): Search term for service name or description
- `category_id` (optional): Filter by category
- `location` (optional): Location for proximity search
- `min_price` (optional): Minimum price filter
- `max_price` (optional): Maximum price filter
- `sort` (optional): Sort order (price_asc, price_desc, rating_desc, distance_asc)
- `limit` (optional): Number of results per page (default: 20)
- `offset` (optional): Number of results to skip (default: 0)

**Response**:
```json
{
  "success": true,
  "data": {
    "services": [
      {
        "service_id": "uuid",
        "name": "Hair Cut",
        "description": "Professional hair cutting service",
        "price": 50.00,
        "duration_minutes": 60,
        "business_owner_id": "uuid",
        "business_name": "John's Barbershop",
        "category_name": "Beauty & Personal Care",
        "location": {
          "address": "123 Main St, City, State 12345",
          "latitude": 40.7128,
          "longitude": -74.0060,
          "distance": 2.5
        },
        "rating": 4.8,
        "review_count": 125,
        "is_active": true
      }
    ],
    "pagination": {
      "total": 45,
      "limit": 20,
      "offset": 0,
      "has_more": true
    },
    "filters": {
      "categories": [
        {
          "category_id": "uuid",
          "name": "Beauty & Personal Care",
          "service_count": 25
        }
      ],
      "price_range": {
        "min": 15.00,
        "max": 150.00
      }
    }
  }
}
```

### Search Business Owners

Search for business owners and their businesses.

**Endpoint**: `GET /api/business-owners/search`

**Query Parameters**:
- `search` (optional): Search term for business name or description
- `category_id` (optional): Filter by category
- `location` (optional): Location for proximity search
- `sort` (optional): Sort order (rating_desc, distance_asc, name_asc)
- `limit` (optional): Number of results per page (default: 20)
- `offset` (optional): Number of results to skip (default: 0)

**Response**:
```json
{
  "success": true,
  "data": {
    "businesses": [
      {
        "business_owner_id": "uuid",
        "business_name": "John's Barbershop",
        "description": "Professional barbershop services",
        "category_id": "uuid",
        "category_name": "Beauty & Personal Care",
        "location": {
          "address": "123 Main St, City, State 12345",
          "latitude": 40.7128,
          "longitude": -74.0060,
          "distance": 2.5
        },
        "contact_info": "+1234567890",
        "rating": 4.8,
        "review_count": 125,
        "service_count": 8,
        "services": [
          {
            "service_id": "uuid",
            "name": "Hair Cut",
            "price": 50.00,
            "duration_minutes": 60
          }
        ]
      }
    ],
    "pagination": {
      "total": 15,
      "limit": 20,
      "offset": 0,
      "has_more": false
    }
  }
}
```

## Categories

### Get All Categories

Retrieve all service categories.

**Endpoint**: `GET /api/categories`

**Response**:
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "category_id": "uuid",
        "name": "Beauty & Personal Care",
        "description": "Hair, beauty, and personal care services",
        "icon": "beauty-icon",
        "service_count": 150,
        "business_count": 45,
        "is_active": true
      },
      {
        "category_id": "uuid",
        "name": "Health & Wellness",
        "description": "Health, fitness, and wellness services",
        "icon": "health-icon",
        "service_count": 89,
        "business_count": 32,
        "is_active": true
      }
    ]
  }
}
```

### Get Category Details

Get detailed information about a specific category.

**Endpoint**: `GET /api/categories/:category_id`

**Response**:
```json
{
  "success": true,
  "data": {
    "category_id": "uuid",
    "name": "Beauty & Personal Care",
    "description": "Hair, beauty, and personal care services",
    "icon": "beauty-icon",
    "service_count": 150,
    "business_count": 45,
    "is_active": true,
    "popular_services": [
      {
        "service_id": "uuid",
        "name": "Hair Cut",
        "average_price": 45.00,
        "booking_count": 1250
      }
    ],
    "top_businesses": [
      {
        "business_owner_id": "uuid",
        "business_name": "John's Barbershop",
        "rating": 4.8,
        "review_count": 125
      }
    ]
  }
}
```

## Notifications

### Get Notifications

Retrieve notifications for the authenticated user.

**Endpoint**: `GET /api/notifications`

**Headers**: `Authorization: Bearer <access_token>`

**Query Parameters**:
- `unread_only` (optional): Only return unread notifications (true/false)
- `type` (optional): Filter by notification type
- `limit` (optional): Number of results per page (default: 20)
- `offset` (optional): Number of results to skip (default: 0)

**Response**:
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "notification_id": "uuid",
        "type": "appointment_confirmed",
        "title": "Appointment Confirmed",
        "message": "Your appointment for Hair Cut has been confirmed",
        "data": {
          "appointment_id": "uuid",
          "service_name": "Hair Cut",
          "start_time": "2024-01-16T14:00:00.000Z"
        },
        "is_read": false,
        "created_at": "2024-01-15T10:30:00.000Z"
      }
    ],
    "pagination": {
      "total": 25,
      "limit": 20,
      "offset": 0,
      "has_more": true
    },
    "unread_count": 5
  }
}
```

### Mark Notification as Read

Mark a specific notification as read.

**Endpoint**: `PUT /api/notifications/:notification_id/read`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "notification_id": "uuid",
    "is_read": true,
    "read_at": "2024-01-15T10:35:00.000Z"
  },
  "message": "Notification marked as read"
}
```

### Mark All Notifications as Read

Mark all notifications as read for the authenticated user.

**Endpoint**: `PUT /api/notifications/read-all`

**Headers**: `Authorization: Bearer <access_token>`

**Response**:
```json
{
  "success": true,
  "data": {
    "marked_count": 5
  },
  "message": "All notifications marked as read"
}
```

## System Endpoints

### Health Check

Check the health status of the API.

**Endpoint**: `GET /health`

**Response**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "uptime": 86400,
    "version": "1.0.0",
    "environment": "production",
    "database": {
      "status": "healthy",
      "response_time": 15
    },
    "memory": {
      "used": 256,
      "total": 512,
      "usage_percent": 50
    }
  }
}
```

### API Metrics

Get API performance metrics (requires admin access).

**Endpoint**: `GET /metrics`

**Headers**: `Authorization: Bearer <admin_access_token>`

**Response**: Prometheus-formatted metrics

### API Version

Get API version information.

**Endpoint**: `GET /api/version`

**Response**:
```json
{
  "success": true,
  "data": {
    "version": "1.0.0",
    "build": "20240115-1030",
    "environment": "production",
    "features": [
      "authentication",
      "appointments",
      "search",
      "notifications"
    ]
  }
}
```

## Webhooks

The BookNGo API supports webhooks for real-time notifications of important events.

### Webhook Events

- `appointment.created` - New appointment booked
- `appointment.confirmed` - Appointment confirmed by business owner
- `appointment.cancelled` - Appointment cancelled
- `appointment.completed` - Appointment marked as completed
- `user.registered` - New user registration
- `service.created` - New service added

### Webhook Payload Format

```json
{
  "event": "appointment.created",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "data": {
    "appointment_id": "uuid",
    "customer_id": "uuid",
    "business_owner_id": "uuid",
    "service_id": "uuid",
    "start_time": "2024-01-16T14:00:00.000Z",
    "status": "pending"
  }
}
```

## SDK and Code Examples

### JavaScript/Node.js Example

```javascript
const axios = require('axios');

class BookNGoAPI {
  constructor(baseURL, accessToken) {
    this.client = axios.create({
      baseURL,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
  }

  async searchServices(params) {
    const response = await this.client.get('/api/services/search', { params });
    return response.data;
  }

  async bookAppointment(serviceId, startTime, endTime) {
    const response = await this.client.post('/api/appointments', {
      service_id: serviceId,
      start_time: startTime,
      end_time: endTime
    });
    return response.data;
  }

  async getMyAppointments() {
    const response = await this.client.get('/api/customers/appointments');
    return response.data;
  }
}

// Usage
const api = new BookNGoAPI('https://api.yourdomain.com', 'your_access_token');
const services = await api.searchServices({ search: 'haircut', category_id: 'uuid' });
```

### React Native Example

```javascript
import AsyncStorage from '@react-native-async-storage/async-storage';

class BookNGoService {
  constructor() {
    this.baseURL = 'https://api.yourdomain.com';
  }

  async getAuthHeaders() {
    const token = await AsyncStorage.getItem('access_token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  async apiCall(endpoint, method = 'GET', data = null) {
    const headers = await this.getAuthHeaders();
    
    const config = {
      method,
      headers,
      body: data ? JSON.stringify(data) : null
    };

    const response = await fetch(`${this.baseURL}${endpoint}`, config);
    return await response.json();
  }

  async login(email, password) {
    const response = await this.apiCall('/api/auth/login', 'POST', {
      email,
      password
    });
    
    if (response.success) {
      await AsyncStorage.setItem('access_token', response.data.tokens.access_token);
      await AsyncStorage.setItem('refresh_token', response.data.tokens.refresh_token);
    }
    
    return response;
  }

  async getDashboard() {
    return await this.apiCall('/api/customers/dashboard');
  }
}
```

This comprehensive API documentation provides all the information needed to integrate with the BookNGo API, including detailed endpoint descriptions, request/response formats, authentication requirements, and code examples for common use cases.

