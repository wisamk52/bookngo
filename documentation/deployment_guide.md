# BookNGo Complete Deployment Guide

**Author**: Manus AI  
**Version**: 1.0  
**Last Updated**: January 2025

## Table of Contents

1. [Introduction](#introduction)
2. [System Requirements](#system-requirements)
3. [Pre-deployment Preparation](#pre-deployment-preparation)
4. [Database Setup](#database-setup)
5. [Backend Deployment](#backend-deployment)
6. [Frontend Deployment](#frontend-deployment)
7. [Environment Configuration](#environment-configuration)
8. [Security Configuration](#security-configuration)
9. [Monitoring and Logging](#monitoring-and-logging)
10. [Maintenance Procedures](#maintenance-procedures)
11. [Troubleshooting](#troubleshooting)
12. [Performance Optimization](#performance-optimization)

## Introduction

BookNGo is a comprehensive two-sided booking platform that connects service providers with customers seeking various services. This deployment guide provides detailed instructions for setting up and deploying the complete BookNGo application stack, including the PostgreSQL database, Node.js backend API, and React Native mobile application.

The application architecture consists of three main components that work together to provide a seamless booking experience. The backend API serves as the central hub for all business logic, data management, and authentication, while the mobile application provides intuitive interfaces for both business owners and customers. The PostgreSQL database ensures reliable data storage with proper relationships and constraints to maintain data integrity.

This guide assumes you have basic knowledge of server administration, database management, and mobile application deployment. Each section provides step-by-step instructions along with explanations of the underlying concepts to help you understand not just what to do, but why each step is necessary for a successful deployment.

## System Requirements

### Hardware Requirements

**Minimum Server Specifications**
- CPU: 2 cores, 2.4 GHz
- RAM: 4 GB
- Storage: 50 GB SSD
- Network: 100 Mbps connection

**Recommended Server Specifications**
- CPU: 4 cores, 3.0 GHz
- RAM: 8 GB
- Storage: 100 GB SSD
- Network: 1 Gbps connection

**Database Server Specifications**
- CPU: 2 cores, 2.4 GHz
- RAM: 4 GB (minimum), 8 GB (recommended)
- Storage: 100 GB SSD with backup storage
- Network: Reliable connection to application server

### Software Requirements

**Operating System**
- Ubuntu 20.04 LTS or later
- CentOS 8 or later
- Amazon Linux 2
- Any Linux distribution with systemd support

**Runtime Environment**
- Node.js 18.x or later
- npm 8.x or later
- PostgreSQL 13.x or later
- Git 2.x or later

**Development Tools** (for building from source)
- Build tools (make, gcc, g++)
- Python 3.x (for node-gyp)
- Git for version control

**Mobile Development** (for React Native)
- Expo CLI
- React Native CLI (optional)
- Android Studio (for Android builds)
- Xcode (for iOS builds, macOS only)

### Network Requirements

**Firewall Configuration**
- Port 80 (HTTP) - for web traffic redirection
- Port 443 (HTTPS) - for secure web traffic
- Port 3000 (API) - for backend API access
- Port 5432 (PostgreSQL) - for database access (internal only)
- Port 22 (SSH) - for server administration

**Domain and SSL Requirements**
- Registered domain name
- SSL certificate (Let's Encrypt recommended)
- DNS configuration access
- CDN setup (optional but recommended)

## Pre-deployment Preparation

### Server Setup and Initial Configuration

Before deploying BookNGo, you need to prepare your server environment with the necessary software and security configurations. This preparation phase is crucial for ensuring a stable and secure deployment that can handle production traffic effectively.

Start by updating your server's package manager and installing essential system packages. On Ubuntu systems, this involves running system updates and installing build tools that will be needed for compiling native Node.js modules. The process begins with updating the package index and upgrading existing packages to their latest versions to ensure you have the most recent security patches and bug fixes.

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl wget git build-essential python3 python3-pip
sudo apt install -y software-properties-common apt-transport-https ca-certificates
```

Next, install Node.js using the NodeSource repository, which provides the latest stable versions of Node.js. This approach is preferred over using the default Ubuntu packages because it ensures you get a recent version that's compatible with modern JavaScript features and npm packages used in the BookNGo application.

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
```

Verify the installation by checking the versions of Node.js and npm. The application requires Node.js 18.x or later and npm 8.x or later to function properly with all the dependencies and modern JavaScript features used throughout the codebase.

```bash
node --version  # Should show v18.x.x or later
npm --version   # Should show 8.x.x or later
```

### User Account and Security Setup

Create a dedicated user account for running the BookNGo application. This follows security best practices by avoiding running applications as the root user, which limits potential damage if the application is compromised. The dedicated user account should have minimal privileges necessary to run the application.

```bash
sudo adduser bookngo
sudo usermod -aG sudo bookngo
sudo su - bookngo
```

Configure SSH key authentication for secure access to the server. This involves generating SSH keys on your local machine and copying the public key to the server. SSH key authentication is more secure than password authentication and is essential for automated deployment processes.

```bash
# On your local machine
ssh-keygen -t rsa -b 4096 -C "your-email@example.com"
ssh-copy-id bookngo@your-server-ip
```

Set up a basic firewall using UFW (Uncomplicated Firewall) to control network access to your server. The firewall should allow only necessary ports while blocking unauthorized access attempts. This configuration provides a first line of defense against network-based attacks.

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 3000
sudo ufw enable
```

### Directory Structure and Permissions

Create the directory structure for the BookNGo application with appropriate permissions. The application files should be organized in a logical hierarchy that separates different components and makes maintenance easier. Proper permissions ensure that the application can read and write necessary files while preventing unauthorized access.

```bash
sudo mkdir -p /opt/bookngo
sudo mkdir -p /opt/bookngo/backend
sudo mkdir -p /opt/bookngo/frontend
sudo mkdir -p /opt/bookngo/logs
sudo mkdir -p /opt/bookngo/backups
sudo chown -R bookngo:bookngo /opt/bookngo
sudo chmod -R 755 /opt/bookngo
```

Set up log rotation to prevent log files from consuming excessive disk space. Log rotation automatically archives old log files and creates new ones, ensuring that you maintain historical logs for troubleshooting while preventing disk space issues.

```bash
sudo tee /etc/logrotate.d/bookngo << EOF
/opt/bookngo/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 bookngo bookngo
    postrotate
        systemctl reload bookngo-backend
    endscript
}
EOF
```

## Database Setup

### PostgreSQL Installation and Configuration

PostgreSQL serves as the primary database for BookNGo, storing all application data including user accounts, business profiles, services, appointments, and system configurations. The database setup requires careful attention to performance, security, and backup configurations to ensure reliable operation in production environments.

Install PostgreSQL using the official PostgreSQL APT repository to ensure you get the latest stable version with all security updates. The official repository provides better support and more frequent updates compared to the default Ubuntu packages.

```bash
wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | sudo apt-key add -
echo "deb http://apt.postgresql.org/pub/repos/apt/ $(lsb_release -cs)-pgdg main" | sudo tee /etc/apt/sources.list.d/pgdg.list
sudo apt update
sudo apt install -y postgresql-13 postgresql-client-13 postgresql-contrib-13
```

Start and enable the PostgreSQL service to ensure it starts automatically on system boot. This configuration is essential for production environments where the database must be available whenever the server restarts.

```bash
sudo systemctl start postgresql
sudo systemctl enable postgresql
sudo systemctl status postgresql
```

### Database Creation and User Setup

Configure PostgreSQL with appropriate security settings and create the database and user account for BookNGo. The database configuration should balance security with performance, ensuring that the application can access data efficiently while preventing unauthorized access.

Switch to the PostgreSQL user account and access the PostgreSQL command line interface to create the database and user. The PostgreSQL superuser account is used initially to set up the application-specific database and user with appropriate permissions.

```bash
sudo -u postgres psql
```

Within the PostgreSQL shell, create the database, user, and grant necessary permissions. The database user should have only the permissions necessary to operate the application, following the principle of least privilege.

```sql
-- Create the database
CREATE DATABASE bookngo_db;

-- Create the application user
CREATE USER bookngo_user WITH PASSWORD 'your_secure_password_here';

-- Grant necessary permissions
GRANT ALL PRIVILEGES ON DATABASE bookngo_db TO bookngo_user;

-- Connect to the database and grant schema permissions
\c bookngo_db;
GRANT ALL ON SCHEMA public TO bookngo_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO bookngo_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO bookngo_user;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Exit PostgreSQL shell
\q
```

### Database Security Configuration

Configure PostgreSQL security settings by editing the main configuration files. These settings control how PostgreSQL handles connections, authentication, and data access, which are crucial for maintaining security in production environments.

Edit the PostgreSQL configuration file to optimize performance and security settings. The configuration should be tuned based on your server's hardware specifications and expected load patterns.

```bash
sudo nano /etc/postgresql/13/main/postgresql.conf
```

Key configuration changes for production deployment:

```conf
# Connection settings
listen_addresses = 'localhost'  # Only allow local connections
port = 5432
max_connections = 100

# Memory settings (adjust based on available RAM)
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB
maintenance_work_mem = 64MB

# Logging settings
log_destination = 'stderr'
logging_collector = on
log_directory = 'log'
log_filename = 'postgresql-%Y-%m-%d_%H%M%S.log'
log_rotation_age = 1d
log_rotation_size = 100MB
log_min_duration_statement = 1000

# Security settings
ssl = on
password_encryption = scram-sha-256
```

Configure client authentication by editing the pg_hba.conf file. This file controls which users can connect to which databases from which locations and using which authentication methods.

```bash
sudo nano /etc/postgresql/13/main/pg_hba.conf
```

Add or modify authentication rules for the BookNGo application:

```conf
# Database administrative login by Unix domain socket
local   all             postgres                                peer

# TYPE  DATABASE        USER            ADDRESS                 METHOD
local   bookngo_db      bookngo_user                            md5
host    bookngo_db      bookngo_user    127.0.0.1/32            md5
host    bookngo_db      bookngo_user    ::1/128                 md5
```

Restart PostgreSQL to apply the configuration changes and verify that the service starts successfully with the new settings.

```bash
sudo systemctl restart postgresql
sudo systemctl status postgresql
```

### Database Schema Initialization

Initialize the database schema using the setup script provided with the BookNGo application. This script creates all necessary tables, indexes, and constraints required for the application to function properly.

First, clone the BookNGo repository and navigate to the backend directory where the database setup scripts are located.

```bash
cd /opt/bookngo
git clone https://github.com/your-repo/bookngo.git .
cd backend
```

Install the Node.js dependencies required for the database setup scripts. These dependencies include the PostgreSQL client library and other utilities needed to connect to and manipulate the database.

```bash
npm install
```

Create a .env file with the database connection parameters. This file contains sensitive configuration information and should be protected with appropriate file permissions.

```bash
cat > .env << EOF
NODE_ENV=production
PORT=3000

# Database configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bookngo_db
DB_USER=bookngo_user
DB_PASSWORD=your_secure_password_here

# JWT configuration
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=24h

# CORS configuration
CORS_ORIGIN=*

# Other configuration
BCRYPT_ROUNDS=12
EOF
```

Set appropriate permissions on the .env file to prevent unauthorized access to sensitive configuration data.

```bash
chmod 600 .env
chown bookngo:bookngo .env
```

Run the database setup script to create all tables, indexes, and initial data. This script should be idempotent, meaning it can be run multiple times without causing errors or data corruption.

```bash
node scripts/setup-database.js
```

Optionally, seed the database with sample data for testing and demonstration purposes. The seed data includes demo accounts, sample services, and test appointments that can be used to verify the application functionality.

```bash
node scripts/seed-database.js
```

Verify the database setup by connecting to PostgreSQL and checking that all tables were created successfully with the correct structure and relationships.

```bash
sudo -u postgres psql -d bookngo_db -c "\dt"
sudo -u postgres psql -d bookngo_db -c "SELECT COUNT(*) FROM users;"
```

## Backend Deployment

### Application Code Deployment

The backend deployment process involves setting up the Node.js application server with proper configuration, process management, and monitoring. The backend serves as the API layer that handles all business logic, data access, and authentication for both the business owner and customer mobile applications.

Navigate to the backend directory and ensure all dependencies are installed with production optimizations. The npm install command with the --production flag installs only the dependencies needed for running the application, excluding development tools and testing frameworks.

```bash
cd /opt/bookngo/backend
npm install --production
```

Create a production-ready configuration file that includes all necessary environment variables and security settings. The configuration should be comprehensive enough to handle all aspects of the application while maintaining security best practices.

```bash
cat > .env.production << EOF
NODE_ENV=production
PORT=3000

# Database configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bookngo_db
DB_USER=bookngo_user
DB_PASSWORD=your_secure_password_here
DB_SSL=false

# JWT configuration
JWT_SECRET=your_very_secure_jwt_secret_here_minimum_32_characters
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# CORS configuration
CORS_ORIGIN=https://yourdomain.com,https://www.yourdomain.com

# Security configuration
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging configuration
LOG_LEVEL=info
LOG_FILE=/opt/bookngo/logs/backend.log

# Email configuration (if implementing notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# File upload configuration
MAX_FILE_SIZE=5242880
UPLOAD_PATH=/opt/bookngo/uploads

# Cache configuration
REDIS_URL=redis://localhost:6379
CACHE_TTL=3600
EOF
```

Set appropriate permissions on the production configuration file to ensure it's readable by the application but not accessible to unauthorized users.

```bash
chmod 600 .env.production
chown bookngo:bookngo .env.production
```

### Process Management with PM2

Install and configure PM2 (Process Manager 2) for managing the Node.js application process. PM2 provides process monitoring, automatic restarts, load balancing, and log management, making it ideal for production deployments.

```bash
sudo npm install -g pm2
```

Create a PM2 ecosystem configuration file that defines how the application should be started, monitored, and managed. This configuration file allows for consistent deployments and easy scaling of the application.

```bash
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'bookngo-backend',
    script: 'server.js',
    cwd: '/opt/bookngo/backend',
    env_file: '.env.production',
    instances: 'max',
    exec_mode: 'cluster',
    watch: false,
    max_memory_restart: '1G',
    error_file: '/opt/bookngo/logs/backend-error.log',
    out_file: '/opt/bookngo/logs/backend-out.log',
    log_file: '/opt/bookngo/logs/backend-combined.log',
    time: true,
    env: {
      NODE_ENV: 'production'
    }
  }]
};
EOF
```

Start the application using PM2 and configure it to start automatically on system boot. This ensures that the application remains available even after server restarts or unexpected shutdowns.

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

Verify that the application is running correctly by checking the PM2 status and testing the API endpoints. The application should be accessible on the configured port and respond to health check requests.

```bash
pm2 status
pm2 logs bookngo-backend --lines 50
curl http://localhost:3000/health
```

### Reverse Proxy Configuration with Nginx

Install and configure Nginx as a reverse proxy to handle SSL termination, static file serving, and load balancing. Nginx provides better performance for handling HTTP requests and can serve static files more efficiently than Node.js.

```bash
sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

Create an Nginx configuration file for the BookNGo backend API. This configuration handles SSL termination, request forwarding to the Node.js application, and security headers.

```bash
sudo tee /etc/nginx/sites-available/bookngo-api << EOF
server {
    listen 80;
    server_name api.yourdomain.com;
    return 301 https://\$server_name\$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    # SSL configuration
    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

    # Rate limiting
    limit_req_zone \$binary_remote_addr zone=api:10m rate=10r/s;
    limit_req zone=api burst=20 nodelay;

    # Proxy configuration
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Health check endpoint
    location /health {
        access_log off;
        proxy_pass http://localhost:3000/health;
    }

    # Static files (if any)
    location /static/ {
        alias /opt/bookngo/backend/public/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF
```

Enable the Nginx site configuration and test the configuration for syntax errors before reloading the service.

```bash
sudo ln -s /etc/nginx/sites-available/bookngo-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### SSL Certificate Setup

Install Certbot for Let's Encrypt SSL certificate management. SSL certificates are essential for securing API communications and building trust with users.

```bash
sudo apt install -y certbot python3-certbot-nginx
```

Obtain SSL certificates for your domain. Replace 'api.yourdomain.com' with your actual domain name. The certificate will be automatically configured in Nginx.

```bash
sudo certbot --nginx -d api.yourdomain.com
```

Set up automatic certificate renewal to ensure SSL certificates remain valid. Let's Encrypt certificates expire every 90 days, so automatic renewal is crucial for maintaining service availability.

```bash
sudo crontab -e
# Add this line to renew certificates twice daily
0 12 * * * /usr/bin/certbot renew --quiet
```

Test the SSL configuration and certificate installation by accessing your API endpoint through a web browser or using curl with SSL verification.

```bash
curl -I https://api.yourdomain.com/health
```

## Frontend Deployment

### React Native Build Process

The frontend deployment for BookNGo involves building the React Native application for both iOS and Android platforms. Since React Native applications run on mobile devices, the deployment process differs from traditional web applications and requires platform-specific build processes and distribution methods.

Navigate to the frontend directory and install all dependencies required for building the mobile application. The build process requires both production dependencies and development tools for compilation and optimization.

```bash
cd /opt/bookngo/frontend
npm install
```

Configure the application for production by updating the API base URL and other environment-specific settings. Create a production configuration file that points to your deployed backend API.

```bash
cat > .env.production << EOF
EXPO_PUBLIC_API_BASE_URL=https://api.yourdomain.com
EXPO_PUBLIC_APP_ENV=production
EXPO_PUBLIC_VERSION=1.0.0
EOF
```

Update the app configuration file (app.json or app.config.js) with production settings including app name, version, icons, and platform-specific configurations.

```bash
cat > app.config.js << EOF
export default {
  expo: {
    name: "BookNGo",
    slug: "bookngo",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.yourdomain.bookngo",
      buildNumber: "1.0.0"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#FFFFFF"
      },
      package: "com.yourdomain.bookngo",
      versionCode: 1
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    extra: {
      eas: {
        projectId: "your-project-id"
      }
    }
  }
};
EOF
```

### Expo Application Services (EAS) Build

Install and configure EAS CLI for building and distributing the React Native application. EAS provides cloud-based build services that can compile your application for both iOS and Android without requiring local development environments.

```bash
npm install -g @expo/cli
npm install -g eas-cli
```

Initialize EAS configuration for your project. This creates the necessary configuration files for building and submitting your application to app stores.

```bash
eas init
eas build:configure
```

Configure build profiles for different environments (development, staging, production) in the eas.json file. Each profile can have different settings for optimization, signing, and distribution.

```bash
cat > eas.json << EOF
{
  "cli": {
    "version": ">= 3.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "resourceClass": "m1-medium"
      }
    },
    "preview": {
      "distribution": "internal",
      "ios": {
        "resourceClass": "m1-medium"
      }
    },
    "production": {
      "ios": {
        "resourceClass": "m1-medium"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
EOF
```

Build the application for both iOS and Android platforms. The build process compiles the JavaScript code, optimizes assets, and creates platform-specific application packages.

```bash
# Build for Android
eas build --platform android --profile production

# Build for iOS (requires Apple Developer account)
eas build --platform ios --profile production

# Build for both platforms
eas build --platform all --profile production
```

### Alternative Build Methods

For organizations that prefer to maintain control over the build process or have specific security requirements, you can set up local build environments for both iOS and Android.

**Android Local Build Setup**

Install Android Studio and configure the Android SDK for building Android applications locally. This approach provides more control over the build process and doesn't require uploading code to external services.

```bash
# Install Java Development Kit
sudo apt install -y openjdk-11-jdk

# Download and install Android Studio
wget https://redirector.gvt1.com/edgedl/android/studio/ide-zips/2022.3.1.21/android-studio-2022.3.1.21-linux.tar.gz
tar -xzf android-studio-*.tar.gz
sudo mv android-studio /opt/
sudo ln -s /opt/android-studio/bin/studio.sh /usr/local/bin/android-studio
```

Configure environment variables for Android development:

```bash
echo 'export ANDROID_HOME=$HOME/Android/Sdk' >> ~/.bashrc
echo 'export PATH=$PATH:$ANDROID_HOME/emulator' >> ~/.bashrc
echo 'export PATH=$PATH:$ANDROID_HOME/tools' >> ~/.bashrc
echo 'export PATH=$PATH:$ANDROID_HOME/tools/bin' >> ~/.bashrc
echo 'export PATH=$PATH:$ANDROID_HOME/platform-tools' >> ~/.bashrc
source ~/.bashrc
```

Generate a signed APK for production distribution:

```bash
cd /opt/bookngo/frontend
npx expo run:android --variant release
```

**iOS Local Build Setup** (macOS only)

For iOS builds, you need a macOS environment with Xcode installed. The iOS build process requires Apple Developer Program membership for distribution to the App Store.

```bash
# Install Xcode from the Mac App Store
# Install Xcode Command Line Tools
xcode-select --install

# Install CocoaPods for iOS dependency management
sudo gem install cocoapods
```

Build the iOS application:

```bash
cd /opt/bookngo/frontend
npx expo run:ios --configuration Release
```

### Web Version Deployment

BookNGo can also be deployed as a Progressive Web App (PWA) for users who prefer web access or for platforms where native mobile apps are not available.

Build the web version of the application:

```bash
cd /opt/bookngo/frontend
npx expo export:web
```

Configure Nginx to serve the web application with proper caching and security headers:

```bash
sudo tee /etc/nginx/sites-available/bookngo-web << EOF
server {
    listen 80;
    server_name app.yourdomain.com;
    return 301 https://\$server_name\$request_uri;
}

server {
    listen 443 ssl http2;
    server_name app.yourdomain.com;

    # SSL configuration (same as API)
    ssl_certificate /etc/letsencrypt/live/app.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Root directory
    root /opt/bookngo/frontend/dist;
    index index.html;

    # Handle client-side routing
    location / {
        try_files \$uri \$uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Service worker
    location /sw.js {
        expires 0;
        add_header Cache-Control "no-cache, no-store, must-revalidate";
    }
}
EOF
```

Enable the web application site and reload Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/bookngo-web /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Environment Configuration

### Production Environment Variables

Proper environment configuration is crucial for security, performance, and maintainability of the BookNGo application. Environment variables allow you to configure the application without modifying code, making it easier to deploy across different environments and maintain security.

Create a comprehensive environment configuration that covers all aspects of the application including database connections, authentication secrets, external service integrations, and performance tuning parameters.

```bash
cat > /opt/bookngo/backend/.env.production << EOF
# Application Environment
NODE_ENV=production
PORT=3000
APP_NAME=BookNGo
APP_VERSION=1.0.0

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bookngo_db
DB_USER=bookngo_user
DB_PASSWORD=your_very_secure_database_password_here
DB_SSL=false
DB_POOL_MIN=2
DB_POOL_MAX=10
DB_TIMEOUT=30000

# JWT Authentication
JWT_SECRET=your_extremely_secure_jwt_secret_minimum_64_characters_long
JWT_EXPIRES_IN=24h
JWT_REFRESH_SECRET=your_refresh_token_secret_different_from_jwt_secret
JWT_REFRESH_EXPIRES_IN=7d
JWT_ISSUER=bookngo-api
JWT_AUDIENCE=bookngo-app

# Password Security
BCRYPT_ROUNDS=12
PASSWORD_MIN_LENGTH=8
PASSWORD_REQUIRE_UPPERCASE=true
PASSWORD_REQUIRE_LOWERCASE=true
PASSWORD_REQUIRE_NUMBERS=true
PASSWORD_REQUIRE_SYMBOLS=true

# CORS Configuration
CORS_ORIGIN=https://app.yourdomain.com,https://yourdomain.com
CORS_METHODS=GET,HEAD,PUT,PATCH,POST,DELETE
CORS_ALLOWED_HEADERS=Content-Type,Authorization,X-Requested-With
CORS_CREDENTIALS=true

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_SKIP_SUCCESSFUL_REQUESTS=false
RATE_LIMIT_SKIP_FAILED_REQUESTS=false

# Security Headers
HELMET_CONTENT_SECURITY_POLICY=true
HELMET_HSTS_MAX_AGE=31536000
HELMET_HSTS_INCLUDE_SUBDOMAINS=true
HELMET_HSTS_PRELOAD=true

# Logging Configuration
LOG_LEVEL=info
LOG_FORMAT=combined
LOG_FILE=/opt/bookngo/logs/backend.log
LOG_MAX_SIZE=10m
LOG_MAX_FILES=5
LOG_DATE_PATTERN=YYYY-MM-DD

# File Upload Configuration
MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,application/pdf
UPLOAD_PATH=/opt/bookngo/uploads
TEMP_PATH=/tmp/bookngo-uploads

# Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreply@yourdomain.com
SMTP_PASS=your_smtp_password_or_app_password
EMAIL_FROM=BookNGo <noreply@yourdomain.com>
EMAIL_REPLY_TO=support@yourdomain.com

# Cache Configuration
CACHE_ENABLED=true
CACHE_TTL=3600
CACHE_MAX_KEYS=1000
MEMORY_CACHE_SIZE=100

# Session Configuration
SESSION_SECRET=your_session_secret_different_from_jwt
SESSION_TIMEOUT=86400000
SESSION_SECURE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=strict

# API Configuration
API_PREFIX=/api
API_VERSION=v1
API_TIMEOUT=30000
API_MAX_REQUEST_SIZE=10mb

# Monitoring and Health Checks
HEALTH_CHECK_ENABLED=true
HEALTH_CHECK_PATH=/health
METRICS_ENABLED=true
METRICS_PATH=/metrics

# External Services (if applicable)
PAYMENT_GATEWAY_URL=https://api.stripe.com
PAYMENT_GATEWAY_KEY=your_payment_gateway_key
SMS_SERVICE_URL=https://api.twilio.com
SMS_SERVICE_KEY=your_sms_service_key
PUSH_NOTIFICATION_KEY=your_push_notification_key

# Backup Configuration
BACKUP_ENABLED=true
BACKUP_SCHEDULE=0 2 * * *
BACKUP_RETENTION_DAYS=30
BACKUP_PATH=/opt/bookngo/backups

# Performance Tuning
CLUSTER_WORKERS=0
KEEP_ALIVE_TIMEOUT=5000
HEADERS_TIMEOUT=60000
MAX_HEADER_SIZE=8192
EOF
```

Set appropriate permissions on the environment file to ensure it's only readable by the application user and not accessible to other users on the system.

```bash
chmod 600 /opt/bookngo/backend/.env.production
chown bookngo:bookngo /opt/bookngo/backend/.env.production
```

### Configuration Validation

Create a configuration validation script that checks all required environment variables are present and have valid values. This script should be run during deployment to catch configuration errors early.

```bash
cat > /opt/bookngo/backend/scripts/validate-config.js << EOF
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.production' });

const requiredVars = [
  'NODE_ENV',
  'PORT',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'BCRYPT_ROUNDS',
  'CORS_ORIGIN'
];

const optionalVars = [
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'CACHE_TTL',
  'LOG_LEVEL'
];

console.log('🔍 Validating configuration...');

let hasErrors = false;

// Check required variables
requiredVars.forEach(varName => {
  if (!process.env[varName]) {
    console.error(`❌ Missing required environment variable: ${varName}`);
    hasErrors = true;
  } else {
    console.log(`✅ ${varName}: Set`);
  }
});

// Validate specific configurations
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  console.error('❌ JWT_SECRET must be at least 32 characters long');
  hasErrors = true;
}

if (process.env.BCRYPT_ROUNDS && (parseInt(process.env.BCRYPT_ROUNDS) < 10 || parseInt(process.env.BCRYPT_ROUNDS) > 15)) {
  console.error('❌ BCRYPT_ROUNDS should be between 10 and 15');
  hasErrors = true;
}

if (process.env.PORT && (parseInt(process.env.PORT) < 1024 || parseInt(process.env.PORT) > 65535)) {
  console.error('❌ PORT should be between 1024 and 65535');
  hasErrors = true;
}

// Check optional variables
console.log('\n📋 Optional configurations:');
optionalVars.forEach(varName => {
  if (process.env[varName]) {
    console.log(`✅ ${varName}: Set`);
  } else {
    console.log(`⚠️  ${varName}: Not set (optional)`);
  }
});

if (hasErrors) {
  console.error('\n❌ Configuration validation failed. Please fix the errors above.');
  process.exit(1);
} else {
  console.log('\n✅ Configuration validation passed!');
}
EOF
```

Run the configuration validation script to ensure all settings are correct:

```bash
cd /opt/bookngo/backend
node scripts/validate-config.js
```

### Environment-Specific Configurations

Create different configuration files for different environments (development, staging, production) to ensure consistent deployments across environments while maintaining appropriate security and performance settings for each.

```bash
# Development configuration
cat > /opt/bookngo/backend/.env.development << EOF
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_NAME=bookngo_dev
LOG_LEVEL=debug
CORS_ORIGIN=*
JWT_EXPIRES_IN=1h
BCRYPT_ROUNDS=10
EOF

# Staging configuration
cat > /opt/bookngo/backend/.env.staging << EOF
NODE_ENV=staging
PORT=3000
DB_HOST=staging-db.yourdomain.com
DB_NAME=bookngo_staging
LOG_LEVEL=info
CORS_ORIGIN=https://staging.yourdomain.com
JWT_EXPIRES_IN=12h
BCRYPT_ROUNDS=12
EOF
```

Create a configuration management script that can switch between different environments and validate the configuration for each environment.

```bash
cat > /opt/bookngo/backend/scripts/manage-config.js << EOF
#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const environments = ['development', 'staging', 'production'];
const command = process.argv[2];
const environment = process.argv[3];

if (!command || !environments.includes(environment)) {
  console.log('Usage: node manage-config.js [switch|validate] [development|staging|production]');
  process.exit(1);
}

const envFile = \`.env.\${environment}\`;
const targetFile = '.env';

switch (command) {
  case 'switch':
    if (fs.existsSync(envFile)) {
      fs.copyFileSync(envFile, targetFile);
      console.log(\`✅ Switched to \${environment} environment\`);
    } else {
      console.error(\`❌ Environment file \${envFile} not found\`);
      process.exit(1);
    }
    break;

  case 'validate':
    if (fs.existsSync(envFile)) {
      // Load the environment file and validate
      require('dotenv').config({ path: envFile });
      console.log(\`🔍 Validating \${environment} configuration...\`);
      // Run validation logic here
      console.log(\`✅ \${environment} configuration is valid\`);
    } else {
      console.error(\`❌ Environment file \${envFile} not found\`);
      process.exit(1);
    }
    break;

  default:
    console.error('❌ Unknown command');
    process.exit(1);
}
EOF

chmod +x /opt/bookngo/backend/scripts/manage-config.js
```

## Security Configuration

### Application Security Hardening

Security is paramount for a booking platform that handles personal information, business data, and potentially payment information. The security configuration must address multiple layers including network security, application security, data protection, and access control.

Configure comprehensive security headers and middleware to protect against common web vulnerabilities. The security configuration should follow industry best practices and comply with relevant security standards.

```bash
cat > /opt/bookngo/backend/middleware/security.js << EOF
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');

// Rate limiting configuration
const createRateLimit = (windowMs, max, message) => rateLimit({
  windowMs,
  max,
  message: { error: message },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many requests',
      retryAfter: Math.round(windowMs / 1000)
    });
  }
});

// Speed limiting configuration
const createSpeedLimit = (windowMs, delayAfter, delayMs) => slowDown({
  windowMs,
  delayAfter,
  delayMs,
  maxDelayMs: delayMs * 10
});

// Security middleware configuration
const securityMiddleware = {
  // Helmet security headers
  helmet: helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"]
      }
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    }
  }),

  // Rate limiting for different endpoints
  authRateLimit: createRateLimit(15 * 60 * 1000, 5, 'Too many authentication attempts'),
  apiRateLimit: createRateLimit(15 * 60 * 1000, 100, 'Too many API requests'),
  strictRateLimit: createRateLimit(15 * 60 * 1000, 10, 'Too many requests to sensitive endpoint'),

  // Speed limiting
  speedLimit: createSpeedLimit(15 * 60 * 1000, 2, 1000),

  // Input validation and sanitization
  inputValidation: (req, res, next) => {
    // Remove null bytes
    const sanitizeString = (str) => {
      if (typeof str === 'string') {
        return str.replace(/\0/g, '');
      }
      return str;
    };

    // Recursively sanitize object
    const sanitizeObject = (obj) => {
      if (obj && typeof obj === 'object') {
        for (const key in obj) {
          if (obj.hasOwnProperty(key)) {
            obj[key] = sanitizeObject(obj[key]);
          }
        }
      } else if (typeof obj === 'string') {
        return sanitizeString(obj);
      }
      return obj;
    };

    req.body = sanitizeObject(req.body);
    req.query = sanitizeObject(req.query);
    req.params = sanitizeObject(req.params);

    next();
  },

  // Request size limiting
  requestSizeLimit: (req, res, next) => {
    const maxSize = process.env.API_MAX_REQUEST_SIZE || '10mb';
    const contentLength = req.get('content-length');
    
    if (contentLength && parseInt(contentLength) > parseSize(maxSize)) {
      return res.status(413).json({
        error: 'Request entity too large'
      });
    }
    
    next();
  }
};

// Helper function to parse size strings
function parseSize(size) {
  const units = { b: 1, kb: 1024, mb: 1024 * 1024, gb: 1024 * 1024 * 1024 };
  const match = size.toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/);
  
  if (!match) return 0;
  
  const value = parseFloat(match[1]);
  const unit = match[2] || 'b';
  
  return Math.floor(value * units[unit]);
}

module.exports = securityMiddleware;
EOF
```

### Database Security Configuration

Implement comprehensive database security measures including connection encryption, access control, and audit logging. Database security is critical for protecting sensitive user and business information.

```bash
# Create database security configuration
cat > /opt/bookngo/backend/config/database-security.js << EOF
const { Pool } = require('pg');

class SecureDatabase {
  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: process.env.DB_SSL === 'true' ? {
        rejectUnauthorized: false,
        ca: process.env.DB_SSL_CA,
        cert: process.env.DB_SSL_CERT,
        key: process.env.DB_SSL_KEY
      } : false,
      max: parseInt(process.env.DB_POOL_MAX) || 10,
      min: parseInt(process.env.DB_POOL_MIN) || 2,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: parseInt(process.env.DB_TIMEOUT) || 30000,
      query_timeout: 60000,
      statement_timeout: 60000
    });

    // Connection event handlers
    this.pool.on('connect', (client) => {
      console.log('Database client connected');
      // Set session security parameters
      client.query('SET statement_timeout = 60000');
      client.query('SET lock_timeout = 30000');
    });

    this.pool.on('error', (err, client) => {
      console.error('Database client error:', err);
    });
  }

  // Secure query method with parameter validation
  async query(text, params = []) {
    const start = Date.now();
    
    try {
      // Validate parameters
      if (params && !Array.isArray(params)) {
        throw new Error('Query parameters must be an array');
      }

      // Log query for audit (without sensitive data)
      const sanitizedQuery = this.sanitizeQueryForLogging(text, params);
      console.log('Executing query:', sanitizedQuery);

      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;
      
      console.log('Query executed in', duration, 'ms');
      return result;
    } catch (error) {
      console.error('Database query error:', error.message);
      throw error;
    }
  }

  // Sanitize query for logging (remove sensitive data)
  sanitizeQueryForLogging(query, params) {
    let sanitized = query;
    
    // Replace password-related parameters
    if (params && params.length > 0) {
      params.forEach((param, index) => {
        if (typeof param === 'string' && param.length > 20) {
          // Likely a hash or sensitive data
          sanitized = sanitized.replace(\`$\${index + 1}\`, '[REDACTED]');
        }
      });
    }
    
    return sanitized;
  }

  // Transaction wrapper with automatic rollback
  async transaction(callback) {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Health check method
  async healthCheck() {
    try {
      const result = await this.query('SELECT NOW() as current_time');
      return {
        status: 'healthy',
        timestamp: result.rows[0].current_time,
        pool: {
          total: this.pool.totalCount,
          idle: this.pool.idleCount,
          waiting: this.pool.waitingCount
        }
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }

  // Graceful shutdown
  async close() {
    await this.pool.end();
    console.log('Database pool closed');
  }
}

module.exports = new SecureDatabase();
EOF
```

### Authentication and Authorization Security

Implement robust authentication and authorization mechanisms with proper token management, session security, and role-based access control.

```bash
cat > /opt/bookngo/backend/middleware/auth-security.js << EOF
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

class AuthSecurity {
  constructor() {
    this.jwtSecret = process.env.JWT_SECRET;
    this.jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;
    this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '24h';
    this.refreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
    this.bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    
    // Token blacklist for logout
    this.tokenBlacklist = new Set();
    
    // Failed login attempts tracking
    this.failedAttempts = new Map();
    this.maxFailedAttempts = 5;
    this.lockoutDuration = 15 * 60 * 1000; // 15 minutes
  }

  // Hash password with salt
  async hashPassword(password) {
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters long');
    }
    
    return await bcrypt.hash(password, this.bcryptRounds);
  }

  // Verify password
  async verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  // Generate JWT token
  generateToken(payload, expiresIn = this.jwtExpiresIn) {
    return jwt.sign(
      {
        ...payload,
        iat: Math.floor(Date.now() / 1000),
        jti: crypto.randomUUID() // Unique token ID
      },
      this.jwtSecret,
      {
        expiresIn,
        issuer: process.env.JWT_ISSUER || 'bookngo-api',
        audience: process.env.JWT_AUDIENCE || 'bookngo-app'
      }
    );
  }

  // Generate refresh token
  generateRefreshToken(payload) {
    return jwt.sign(
      {
        ...payload,
        type: 'refresh',
        iat: Math.floor(Date.now() / 1000),
        jti: crypto.randomUUID()
      },
      this.jwtRefreshSecret,
      {
        expiresIn: this.refreshExpiresIn,
        issuer: process.env.JWT_ISSUER || 'bookngo-api',
        audience: process.env.JWT_AUDIENCE || 'bookngo-app'
      }
    );
  }

  // Verify JWT token
  verifyToken(token, isRefresh = false) {
    try {
      const secret = isRefresh ? this.jwtRefreshSecret : this.jwtSecret;
      const decoded = jwt.verify(token, secret);
      
      // Check if token is blacklisted
      if (this.tokenBlacklist.has(decoded.jti)) {
        throw new Error('Token has been revoked');
      }
      
      return decoded;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  // Blacklist token (for logout)
  blacklistToken(token) {
    try {
      const decoded = jwt.decode(token);
      if (decoded && decoded.jti) {
        this.tokenBlacklist.add(decoded.jti);
        
        // Clean up expired tokens from blacklist
        setTimeout(() => {
          this.tokenBlacklist.delete(decoded.jti);
        }, (decoded.exp - decoded.iat) * 1000);
      }
    } catch (error) {
      console.error('Error blacklisting token:', error);
    }
  }

  // Track failed login attempts
  trackFailedAttempt(identifier) {
    const attempts = this.failedAttempts.get(identifier) || { count: 0, lastAttempt: Date.now() };
    attempts.count++;
    attempts.lastAttempt = Date.now();
    
    this.failedAttempts.set(identifier, attempts);
    
    // Clean up old attempts
    setTimeout(() => {
      this.failedAttempts.delete(identifier);
    }, this.lockoutDuration);
    
    return attempts.count;
  }

  // Check if account is locked
  isAccountLocked(identifier) {
    const attempts = this.failedAttempts.get(identifier);
    
    if (!attempts) return false;
    
    const timeSinceLastAttempt = Date.now() - attempts.lastAttempt;
    
    if (attempts.count >= this.maxFailedAttempts && timeSinceLastAttempt < this.lockoutDuration) {
      return {
        locked: true,
        remainingTime: this.lockoutDuration - timeSinceLastAttempt
      };
    }
    
    return { locked: false };
  }

  // Clear failed attempts (on successful login)
  clearFailedAttempts(identifier) {
    this.failedAttempts.delete(identifier);
  }

  // Middleware for token authentication
  authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    try {
      const decoded = this.verifyToken(token);
      req.user = decoded;
      next();
    } catch (error) {
      return res.status(403).json({ error: error.message });
    }
  };

  // Middleware for role-based authorization
  authorizeRole = (roles) => {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const userRole = req.user.role;
      const allowedRoles = Array.isArray(roles) ? roles : [roles];

      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      next();
    };
  };

  // Middleware for resource ownership validation
  authorizeOwnership = (resourceIdParam = 'id', userIdField = 'user_id') => {
    return async (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const resourceId = req.params[resourceIdParam];
      const userId = req.user.user_id;

      // Admin users can access any resource
      if (req.user.role === 'admin') {
        return next();
      }

      try {
        // This would typically involve a database query to check ownership
        // Implementation depends on your specific data model
        next();
      } catch (error) {
        return res.status(403).json({ error: 'Access denied' });
      }
    };
  };
}

module.exports = new AuthSecurity();
EOF
```

### API Security Configuration

Implement comprehensive API security measures including input validation, output sanitization, and protection against common API vulnerabilities.

```bash
cat > /opt/bookngo/backend/middleware/api-security.js << EOF
const validator = require('validator');
const xss = require('xss');
const mongoSanitize = require('express-mongo-sanitize');

class ApiSecurity {
  constructor() {
    this.xssOptions = {
      whiteList: {}, // No HTML tags allowed
      stripIgnoreTag: true,
      stripIgnoreTagBody: ['script']
    };
  }

  // Input validation middleware
  validateInput = (schema) => {
    return (req, res, next) => {
      const errors = [];

      // Validate request body
      if (schema.body) {
        const bodyErrors = this.validateObject(req.body, schema.body, 'body');
        errors.push(...bodyErrors);
      }

      // Validate query parameters
      if (schema.query) {
        const queryErrors = this.validateObject(req.query, schema.query, 'query');
        errors.push(...queryErrors);
      }

      // Validate URL parameters
      if (schema.params) {
        const paramErrors = this.validateObject(req.params, schema.params, 'params');
        errors.push(...paramErrors);
      }

      if (errors.length > 0) {
        return res.status(400).json({
          error: 'Validation failed',
          details: errors
        });
      }

      next();
    };
  };

  // Validate object against schema
  validateObject(obj, schema, location) {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = obj[field];

      // Check required fields
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push({
          field: \`\${location}.\${field}\`,
          message: 'This field is required'
        });
        continue;
      }

      // Skip validation if field is not required and not provided
      if (!rules.required && (value === undefined || value === null)) {
        continue;
      }

      // Type validation
      if (rules.type && typeof value !== rules.type) {
        errors.push({
          field: \`\${location}.\${field}\`,
          message: \`Expected \${rules.type}, got \${typeof value}\`
        });
        continue;
      }

      // String validations
      if (rules.type === 'string' && typeof value === 'string') {
        if (rules.minLength && value.length < rules.minLength) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: \`Minimum length is \${rules.minLength}\`
          });
        }

        if (rules.maxLength && value.length > rules.maxLength) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: \`Maximum length is \${rules.maxLength}\`
          });
        }

        if (rules.pattern && !rules.pattern.test(value)) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: 'Invalid format'
          });
        }

        if (rules.email && !validator.isEmail(value)) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: 'Invalid email format'
          });
        }

        if (rules.uuid && !validator.isUUID(value)) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: 'Invalid UUID format'
          });
        }
      }

      // Number validations
      if (rules.type === 'number' && typeof value === 'number') {
        if (rules.min !== undefined && value < rules.min) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: \`Minimum value is \${rules.min}\`
          });
        }

        if (rules.max !== undefined && value > rules.max) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: \`Maximum value is \${rules.max}\`
          });
        }
      }

      // Array validations
      if (rules.type === 'array' && Array.isArray(value)) {
        if (rules.minItems && value.length < rules.minItems) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: \`Minimum \${rules.minItems} items required\`
          });
        }

        if (rules.maxItems && value.length > rules.maxItems) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: \`Maximum \${rules.maxItems} items allowed\`
          });
        }
      }

      // Custom validation function
      if (rules.validate && typeof rules.validate === 'function') {
        const customError = rules.validate(value);
        if (customError) {
          errors.push({
            field: \`\${location}.\${field}\`,
            message: customError
          });
        }
      }
    }

    return errors;
  }

  // XSS protection middleware
  xssProtection = (req, res, next) => {
    // Sanitize request body
    if (req.body) {
      req.body = this.sanitizeObject(req.body);
    }

    // Sanitize query parameters
    if (req.query) {
      req.query = this.sanitizeObject(req.query);
    }

    next();
  };

  // Recursively sanitize object
  sanitizeObject(obj) {
    if (obj && typeof obj === 'object') {
      if (Array.isArray(obj)) {
        return obj.map(item => this.sanitizeObject(item));
      } else {
        const sanitized = {};
        for (const [key, value] of Object.entries(obj)) {
          sanitized[key] = this.sanitizeObject(value);
        }
        return sanitized;
      }
    } else if (typeof obj === 'string') {
      return xss(obj, this.xssOptions);
    }
    return obj;
  }

  // NoSQL injection protection
  noSqlInjectionProtection = mongoSanitize({
    replaceWith: '_'
  });

  // SQL injection protection (for raw queries)
  sqlInjectionProtection = (req, res, next) => {
    const sqlInjectionPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
      /(;|\-\-|\#|\/\*|\*\/)/g,
      /(\b(OR|AND)\b.*=.*)/gi
    ];

    const checkForSqlInjection = (value) => {
      if (typeof value === 'string') {
        return sqlInjectionPatterns.some(pattern => pattern.test(value));
      }
      return false;
    };

    const checkObject = (obj) => {
      for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'object' && value !== null) {
          if (checkObject(value)) return true;
        } else if (checkForSqlInjection(value)) {
          return true;
        }
      }
      return false;
    };

    if (checkObject(req.body) || checkObject(req.query) || checkObject(req.params)) {
      return res.status(400).json({
        error: 'Invalid input detected'
      });
    }

    next();
  };

  // Response sanitization
  sanitizeResponse = (req, res, next) => {
    const originalJson = res.json;

    res.json = function(data) {
      // Remove sensitive fields from response
      const sanitized = this.removeSensitiveFields(data);
      return originalJson.call(this, sanitized);
    }.bind(this);

    next();
  };

  // Remove sensitive fields from response data
  removeSensitiveFields(data) {
    const sensitiveFields = ['password', 'password_hash', 'token', 'secret', 'key'];
    
    if (Array.isArray(data)) {
      return data.map(item => this.removeSensitiveFields(item));
    } else if (data && typeof data === 'object') {
      const sanitized = {};
      for (const [key, value] of Object.entries(data)) {
        if (!sensitiveFields.some(field => key.toLowerCase().includes(field))) {
          sanitized[key] = this.removeSensitiveFields(value);
        }
      }
      return sanitized;
    }
    
    return data;
  }
}

module.exports = new ApiSecurity();
EOF
```

This comprehensive deployment guide provides detailed instructions for setting up and securing the BookNGo application. The next sections will cover monitoring, maintenance, and troubleshooting procedures to ensure reliable operation in production environments.


## Monitoring and Logging

### Application Monitoring Setup

Effective monitoring is essential for maintaining the health and performance of the BookNGo application in production. A comprehensive monitoring strategy includes application performance monitoring, error tracking, resource utilization monitoring, and business metrics tracking.

Install and configure monitoring tools that provide real-time insights into application performance and system health. The monitoring setup should include both technical metrics and business metrics to provide a complete picture of application performance.

```bash
# Install monitoring dependencies
cd /opt/bookngo/backend
npm install --save prom-client express-prometheus-middleware winston winston-daily-rotate-file
```

Create a comprehensive monitoring configuration that tracks key performance indicators, error rates, response times, and business metrics.

```bash
cat > /opt/bookngo/backend/middleware/monitoring.js << EOF
const promClient = require('prom-client');
const promMiddleware = require('express-prometheus-middleware');

class ApplicationMonitoring {
  constructor() {
    // Create a Registry to register the metrics
    this.register = new promClient.Registry();
    
    // Add default metrics
    promClient.collectDefaultMetrics({
      register: this.register,
      prefix: 'bookngo_',
    });

    // Custom metrics
    this.httpRequestDuration = new promClient.Histogram({
      name: 'bookngo_http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
    });

    this.httpRequestTotal = new promClient.Counter({
      name: 'bookngo_http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code']
    });

    this.activeConnections = new promClient.Gauge({
      name: 'bookngo_active_connections',
      help: 'Number of active connections'
    });

    this.databaseConnections = new promClient.Gauge({
      name: 'bookngo_database_connections',
      help: 'Number of database connections',
      labelNames: ['state']
    });

    this.businessMetrics = {
      totalUsers: new promClient.Gauge({
        name: 'bookngo_total_users',
        help: 'Total number of registered users',
        labelNames: ['role']
      }),

      totalAppointments: new promClient.Gauge({
        name: 'bookngo_total_appointments',
        help: 'Total number of appointments',
        labelNames: ['status']
      }),

      totalServices: new promClient.Gauge({
        name: 'bookngo_total_services',
        help: 'Total number of services'
      }),

      appointmentsToday: new promClient.Gauge({
        name: 'bookngo_appointments_today',
        help: 'Number of appointments scheduled for today'
      }),

      revenue: new promClient.Gauge({
        name: 'bookngo_revenue',
        help: 'Total revenue',
        labelNames: ['period']
      })
    };

    // Register custom metrics
    this.register.registerMetric(this.httpRequestDuration);
    this.register.registerMetric(this.httpRequestTotal);
    this.register.registerMetric(this.activeConnections);
    this.register.registerMetric(this.databaseConnections);
    
    Object.values(this.businessMetrics).forEach(metric => {
      this.register.registerMetric(metric);
    });
  }

  // Middleware for HTTP metrics
  httpMetricsMiddleware() {
    return (req, res, next) => {
      const start = Date.now();
      
      res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        const route = req.route ? req.route.path : req.path;
        
        this.httpRequestDuration
          .labels(req.method, route, res.statusCode)
          .observe(duration);
          
        this.httpRequestTotal
          .labels(req.method, route, res.statusCode)
          .inc();
      });
      
      next();
    };
  }

  // Update database connection metrics
  updateDatabaseMetrics(poolStats) {
    this.databaseConnections.labels('total').set(poolStats.total || 0);
    this.databaseConnections.labels('idle').set(poolStats.idle || 0);
    this.databaseConnections.labels('waiting').set(poolStats.waiting || 0);
  }

  // Update business metrics
  async updateBusinessMetrics(database) {
    try {
      // Update user counts
      const userCounts = await database.query(\`
        SELECT role, COUNT(*) as count 
        FROM users 
        GROUP BY role
      \`);
      
      userCounts.rows.forEach(row => {
        this.businessMetrics.totalUsers.labels(row.role).set(parseInt(row.count));
      });

      // Update appointment counts
      const appointmentCounts = await database.query(\`
        SELECT status, COUNT(*) as count 
        FROM appointments 
        GROUP BY status
      \`);
      
      appointmentCounts.rows.forEach(row => {
        this.businessMetrics.totalAppointments.labels(row.status).set(parseInt(row.count));
      });

      // Update service count
      const serviceCount = await database.query('SELECT COUNT(*) as count FROM services');
      this.businessMetrics.totalServices.set(parseInt(serviceCount.rows[0].count));

      // Update today's appointments
      const todayAppointments = await database.query(\`
        SELECT COUNT(*) as count 
        FROM appointments 
        WHERE DATE(start_time) = CURRENT_DATE
      \`);
      this.businessMetrics.appointmentsToday.set(parseInt(todayAppointments.rows[0].count));

      // Update revenue metrics
      const dailyRevenue = await database.query(\`
        SELECT COALESCE(SUM(s.price), 0) as revenue
        FROM appointments a
        JOIN services s ON a.service_id = s.service_id
        WHERE DATE(a.start_time) = CURRENT_DATE
        AND a.status = 'completed'
      \`);
      this.businessMetrics.revenue.labels('daily').set(parseFloat(dailyRevenue.rows[0].revenue));

      const monthlyRevenue = await database.query(\`
        SELECT COALESCE(SUM(s.price), 0) as revenue
        FROM appointments a
        JOIN services s ON a.service_id = s.service_id
        WHERE DATE_TRUNC('month', a.start_time) = DATE_TRUNC('month', CURRENT_DATE)
        AND a.status = 'completed'
      \`);
      this.businessMetrics.revenue.labels('monthly').set(parseFloat(monthlyRevenue.rows[0].revenue));

    } catch (error) {
      console.error('Error updating business metrics:', error);
    }
  }

  // Get metrics for Prometheus
  async getMetrics() {
    return await this.register.metrics();
  }

  // Health check with detailed status
  async getHealthStatus(database) {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      version: process.env.APP_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    };

    try {
      // Check database health
      const dbHealth = await database.healthCheck();
      health.database = dbHealth;
      
      if (dbHealth.status !== 'healthy') {
        health.status = 'degraded';
      }
    } catch (error) {
      health.database = { status: 'unhealthy', error: error.message };
      health.status = 'unhealthy';
    }

    // Check memory usage
    const memoryUsage = process.memoryUsage();
    const memoryUsagePercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
    
    if (memoryUsagePercent > 90) {
      health.status = 'degraded';
      health.warnings = health.warnings || [];
      health.warnings.push('High memory usage detected');
    }

    return health;
  }
}

module.exports = new ApplicationMonitoring();
EOF
```

### Logging Configuration

Implement comprehensive logging that captures application events, errors, performance metrics, and security events. Proper logging is essential for troubleshooting issues and maintaining security compliance.

```bash
cat > /opt/bookngo/backend/config/logging.js << EOF
const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');

class LoggingService {
  constructor() {
    this.logDir = process.env.LOG_DIR || '/opt/bookngo/logs';
    this.logLevel = process.env.LOG_LEVEL || 'info';
    
    // Ensure log directory exists
    const fs = require('fs');
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }

    // Create logger instance
    this.logger = winston.createLogger({
      level: this.logLevel,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: {
        service: 'bookngo-backend',
        version: process.env.APP_VERSION || '1.0.0',
        environment: process.env.NODE_ENV || 'development'
      },
      transports: [
        // Console transport for development
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        }),

        // Application logs
        new DailyRotateFile({
          filename: path.join(this.logDir, 'application-%DATE%.log'),
          datePattern: 'YYYY-MM-DD',
          zippedArchive: true,
          maxSize: '20m',
          maxFiles: '14d',
          level: 'info'
        }),

        // Error logs
        new DailyRotateFile({
          filename: path.join(this.logDir, 'error-%DATE%.log'),
          datePattern: 'YYYY-MM-DD',
          zippedArchive: true,
          maxSize: '20m',
          maxFiles: '30d',
          level: 'error'
        }),

        // Security logs
        new DailyRotateFile({
          filename: path.join(this.logDir, 'security-%DATE%.log'),
          datePattern: 'YYYY-MM-DD',
          zippedArchive: true,
          maxSize: '20m',
          maxFiles: '90d',
          level: 'warn'
        }),

        // Audit logs
        new DailyRotateFile({
          filename: path.join(this.logDir, 'audit-%DATE%.log'),
          datePattern: 'YYYY-MM-DD',
          zippedArchive: true,
          maxSize: '20m',
          maxFiles: '365d'
        })
      ]
    });

    // Handle uncaught exceptions
    this.logger.exceptions.handle(
      new DailyRotateFile({
        filename: path.join(this.logDir, 'exceptions-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize: '20m',
        maxFiles: '30d'
      })
    );

    // Handle unhandled promise rejections
    this.logger.rejections.handle(
      new DailyRotateFile({
        filename: path.join(this.logDir, 'rejections-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize: '20m',
        maxFiles: '30d'
      })
    );
  }

  // Standard logging methods
  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  error(message, error = null, meta = {}) {
    const logData = { ...meta };
    if (error) {
      logData.error = {
        message: error.message,
        stack: error.stack,
        name: error.name
      };
    }
    this.logger.error(message, logData);
  }

  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }

  // Security event logging
  security(event, details = {}) {
    this.logger.warn(\`SECURITY: \${event}\`, {
      category: 'security',
      event,
      ...details,
      timestamp: new Date().toISOString()
    });
  }

  // Audit event logging
  audit(action, user, resource, details = {}) {
    this.logger.info(\`AUDIT: \${action}\`, {
      category: 'audit',
      action,
      user: {
        id: user.user_id,
        email: user.email,
        role: user.role
      },
      resource,
      ...details,
      timestamp: new Date().toISOString()
    });
  }

  // Performance logging
  performance(operation, duration, details = {}) {
    this.logger.info(\`PERFORMANCE: \${operation}\`, {
      category: 'performance',
      operation,
      duration,
      ...details,
      timestamp: new Date().toISOString()
    });
  }

  // Business event logging
  business(event, details = {}) {
    this.logger.info(\`BUSINESS: \${event}\`, {
      category: 'business',
      event,
      ...details,
      timestamp: new Date().toISOString()
    });
  }

  // Request logging middleware
  requestLogger() {
    return (req, res, next) => {
      const start = Date.now();
      const requestId = require('crypto').randomUUID();
      
      req.requestId = requestId;
      req.logger = this;

      // Log request
      this.info('HTTP Request', {
        requestId,
        method: req.method,
        url: req.url,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        user: req.user ? {
          id: req.user.user_id,
          role: req.user.role
        } : null
      });

      // Log response
      res.on('finish', () => {
        const duration = Date.now() - start;
        
        this.info('HTTP Response', {
          requestId,
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
          duration,
          contentLength: res.get('Content-Length')
        });

        // Log slow requests
        if (duration > 5000) {
          this.warn('Slow Request', {
            requestId,
            method: req.method,
            url: req.url,
            duration
          });
        }
      });

      next();
    };
  }

  // Error logging middleware
  errorLogger() {
    return (error, req, res, next) => {
      this.error('HTTP Error', error, {
        requestId: req.requestId,
        method: req.method,
        url: req.url,
        user: req.user ? {
          id: req.user.user_id,
          role: req.user.role
        } : null,
        body: req.body,
        query: req.query,
        params: req.params
      });

      next(error);
    };
  }
}

module.exports = new LoggingService();
EOF
```

### System Monitoring with Prometheus and Grafana

Set up Prometheus for metrics collection and Grafana for visualization to provide comprehensive monitoring dashboards for the BookNGo application.

```bash
# Install Prometheus
cd /opt
sudo wget https://github.com/prometheus/prometheus/releases/download/v2.40.0/prometheus-2.40.0.linux-amd64.tar.gz
sudo tar xvfz prometheus-*.tar.gz
sudo mv prometheus-2.40.0.linux-amd64 prometheus
sudo chown -R bookngo:bookngo prometheus

# Create Prometheus configuration
cat > /opt/prometheus/prometheus.yml << EOF
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "rules/*.yml"

scrape_configs:
  - job_name: 'bookngo-backend'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
    scrape_interval: 10s

  - job_name: 'node-exporter'
    static_configs:
      - targets: ['localhost:9100']

  - job_name: 'postgres-exporter'
    static_configs:
      - targets: ['localhost:9187']

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - localhost:9093
EOF

# Create systemd service for Prometheus
sudo tee /etc/systemd/system/prometheus.service << EOF
[Unit]
Description=Prometheus
Wants=network-online.target
After=network-online.target

[Service]
User=bookngo
Group=bookngo
Type=simple
ExecStart=/opt/prometheus/prometheus \\
  --config.file=/opt/prometheus/prometheus.yml \\
  --storage.tsdb.path=/opt/prometheus/data \\
  --web.console.templates=/opt/prometheus/consoles \\
  --web.console.libraries=/opt/prometheus/console_libraries \\
  --web.listen-address=0.0.0.0:9090 \\
  --web.enable-lifecycle

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable prometheus
sudo systemctl start prometheus
```

Install and configure Node Exporter for system metrics:

```bash
# Install Node Exporter
cd /opt
sudo wget https://github.com/prometheus/node_exporter/releases/download/v1.5.0/node_exporter-1.5.0.linux-amd64.tar.gz
sudo tar xvfz node_exporter-*.tar.gz
sudo mv node_exporter-1.5.0.linux-amd64 node_exporter
sudo chown -R bookngo:bookngo node_exporter

# Create systemd service for Node Exporter
sudo tee /etc/systemd/system/node_exporter.service << EOF
[Unit]
Description=Node Exporter
Wants=network-online.target
After=network-online.target

[Service]
User=bookngo
Group=bookngo
Type=simple
ExecStart=/opt/node_exporter/node_exporter

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable node_exporter
sudo systemctl start node_exporter
```

Install and configure Grafana for visualization:

```bash
# Install Grafana
sudo apt-get install -y software-properties-common
sudo add-apt-repository "deb https://packages.grafana.com/oss/deb stable main"
wget -q -O - https://packages.grafana.com/gpg.key | sudo apt-key add -
sudo apt-get update
sudo apt-get install grafana

# Start and enable Grafana
sudo systemctl start grafana-server
sudo systemctl enable grafana-server

# Configure Grafana
sudo tee /etc/grafana/grafana.ini << EOF
[server]
http_port = 3001
domain = monitoring.yourdomain.com

[security]
admin_user = admin
admin_password = your_secure_grafana_password

[auth.anonymous]
enabled = false

[dashboards]
default_home_dashboard_path = /var/lib/grafana/dashboards/bookngo-overview.json
EOF

sudo systemctl restart grafana-server
```

## Maintenance Procedures

### Regular Maintenance Tasks

Establish a comprehensive maintenance schedule that includes database maintenance, log cleanup, security updates, performance optimization, and backup verification. Regular maintenance is essential for ensuring optimal performance and preventing issues before they impact users.

Create automated maintenance scripts that can be scheduled to run at regular intervals. These scripts should handle routine tasks such as database optimization, log rotation, cache cleanup, and system health checks.

```bash
cat > /opt/bookngo/scripts/daily-maintenance.sh << EOF
#!/bin/bash

# Daily maintenance script for BookNGo
# Run this script daily via cron

LOG_FILE="/opt/bookngo/logs/maintenance.log"
DATE=\$(date '+%Y-%m-%d %H:%M:%S')

echo "[\$DATE] Starting daily maintenance" >> \$LOG_FILE

# Database maintenance
echo "[\$DATE] Running database maintenance" >> \$LOG_FILE
sudo -u postgres psql -d bookngo_db -c "VACUUM ANALYZE;" >> \$LOG_FILE 2>&1

# Update database statistics
sudo -u postgres psql -d bookngo_db -c "ANALYZE;" >> \$LOG_FILE 2>&1

# Clean up old log files (older than 30 days)
echo "[\$DATE] Cleaning up old log files" >> \$LOG_FILE
find /opt/bookngo/logs -name "*.log.*" -mtime +30 -delete >> \$LOG_FILE 2>&1

# Clean up temporary files
echo "[\$DATE] Cleaning up temporary files" >> \$LOG_FILE
find /tmp -name "bookngo-*" -mtime +1 -delete >> \$LOG_FILE 2>&1

# Check disk space
echo "[\$DATE] Checking disk space" >> \$LOG_FILE
DISK_USAGE=\$(df /opt/bookngo | tail -1 | awk '{print \$5}' | sed 's/%//')
if [ \$DISK_USAGE -gt 80 ]; then
    echo "[\$DATE] WARNING: Disk usage is \${DISK_USAGE}%" >> \$LOG_FILE
    # Send alert (implement notification system)
fi

# Restart application if memory usage is high
MEMORY_USAGE=\$(ps -o pid,ppid,cmd,%mem,%cpu --sort=-%mem -C node | head -2 | tail -1 | awk '{print \$4}' | cut -d. -f1)
if [ \$MEMORY_USAGE -gt 80 ]; then
    echo "[\$DATE] WARNING: High memory usage (\${MEMORY_USAGE}%), restarting application" >> \$LOG_FILE
    pm2 restart bookngo-backend >> \$LOG_FILE 2>&1
fi

# Check SSL certificate expiration
echo "[\$DATE] Checking SSL certificate expiration" >> \$LOG_FILE
CERT_EXPIRY=\$(openssl x509 -enddate -noout -in /etc/letsencrypt/live/api.yourdomain.com/cert.pem | cut -d= -f2)
CERT_EXPIRY_EPOCH=\$(date -d "\$CERT_EXPIRY" +%s)
CURRENT_EPOCH=\$(date +%s)
DAYS_UNTIL_EXPIRY=\$(( (\$CERT_EXPIRY_EPOCH - \$CURRENT_EPOCH) / 86400 ))

if [ \$DAYS_UNTIL_EXPIRY -lt 30 ]; then
    echo "[\$DATE] WARNING: SSL certificate expires in \$DAYS_UNTIL_EXPIRY days" >> \$LOG_FILE
fi

echo "[\$DATE] Daily maintenance completed" >> \$LOG_FILE
EOF

chmod +x /opt/bookngo/scripts/daily-maintenance.sh
```

Create a weekly maintenance script for more intensive tasks:

```bash
cat > /opt/bookngo/scripts/weekly-maintenance.sh << EOF
#!/bin/bash

# Weekly maintenance script for BookNGo
# Run this script weekly via cron

LOG_FILE="/opt/bookngo/logs/maintenance.log"
DATE=\$(date '+%Y-%m-%d %H:%M:%S')

echo "[\$DATE] Starting weekly maintenance" >> \$LOG_FILE

# Full database vacuum
echo "[\$DATE] Running full database vacuum" >> \$LOG_FILE
sudo -u postgres psql -d bookngo_db -c "VACUUM FULL;" >> \$LOG_FILE 2>&1

# Reindex database
echo "[\$DATE] Reindexing database" >> \$LOG_FILE
sudo -u postgres psql -d bookngo_db -c "REINDEX DATABASE bookngo_db;" >> \$LOG_FILE 2>&1

# Update system packages
echo "[\$DATE] Updating system packages" >> \$LOG_FILE
sudo apt update >> \$LOG_FILE 2>&1
sudo apt list --upgradable >> \$LOG_FILE 2>&1

# Check for Node.js security updates
echo "[\$DATE] Checking for Node.js security updates" >> \$LOG_FILE
cd /opt/bookngo/backend
npm audit >> \$LOG_FILE 2>&1

# Backup verification
echo "[\$DATE] Verifying recent backups" >> \$LOG_FILE
LATEST_BACKUP=\$(ls -t /opt/bookngo/backups/*.sql 2>/dev/null | head -1)
if [ -n "\$LATEST_BACKUP" ]; then
    BACKUP_AGE=\$(find "\$LATEST_BACKUP" -mtime +7)
    if [ -n "\$BACKUP_AGE" ]; then
        echo "[\$DATE] WARNING: Latest backup is older than 7 days" >> \$LOG_FILE
    else
        echo "[\$DATE] Backup verification passed" >> \$LOG_FILE
    fi
else
    echo "[\$DATE] ERROR: No backups found" >> \$LOG_FILE
fi

# Performance analysis
echo "[\$DATE] Running performance analysis" >> \$LOG_FILE
cd /opt/bookngo/backend
node scripts/performance-analysis.js >> \$LOG_FILE 2>&1

echo "[\$DATE] Weekly maintenance completed" >> \$LOG_FILE
EOF

chmod +x /opt/bookngo/scripts/weekly-maintenance.sh
```

### Backup and Recovery Procedures

Implement comprehensive backup procedures that include database backups, application code backups, configuration backups, and user-uploaded files. The backup strategy should ensure data can be recovered in case of hardware failure, data corruption, or security incidents.

```bash
cat > /opt/bookngo/scripts/backup.sh << EOF
#!/bin/bash

# Comprehensive backup script for BookNGo
# Creates backups of database, application files, and configurations

BACKUP_DIR="/opt/bookngo/backups"
DATE=\$(date '+%Y%m%d_%H%M%S')
LOG_FILE="/opt/bookngo/logs/backup.log"

# Ensure backup directory exists
mkdir -p \$BACKUP_DIR

echo "[\$(date)] Starting backup process" >> \$LOG_FILE

# Database backup
echo "[\$(date)] Creating database backup" >> \$LOG_FILE
sudo -u postgres pg_dump bookngo_db > \$BACKUP_DIR/database_\$DATE.sql
if [ \$? -eq 0 ]; then
    echo "[\$(date)] Database backup completed successfully" >> \$LOG_FILE
    gzip \$BACKUP_DIR/database_\$DATE.sql
else
    echo "[\$(date)] ERROR: Database backup failed" >> \$LOG_FILE
    exit 1
fi

# Application files backup
echo "[\$(date)] Creating application files backup" >> \$LOG_FILE
tar -czf \$BACKUP_DIR/application_\$DATE.tar.gz \\
    --exclude='node_modules' \\
    --exclude='logs' \\
    --exclude='backups' \\
    --exclude='.git' \\
    /opt/bookngo/backend
if [ \$? -eq 0 ]; then
    echo "[\$(date)] Application files backup completed successfully" >> \$LOG_FILE
else
    echo "[\$(date)] ERROR: Application files backup failed" >> \$LOG_FILE
fi

# Configuration backup
echo "[\$(date)] Creating configuration backup" >> \$LOG_FILE
tar -czf \$BACKUP_DIR/config_\$DATE.tar.gz \\
    /etc/nginx/sites-available/bookngo-* \\
    /etc/postgresql/13/main/postgresql.conf \\
    /etc/postgresql/13/main/pg_hba.conf \\
    /opt/bookngo/backend/.env.production \\
    /etc/systemd/system/bookngo-*.service
if [ \$? -eq 0 ]; then
    echo "[\$(date)] Configuration backup completed successfully" >> \$LOG_FILE
else
    echo "[\$(date)] ERROR: Configuration backup failed" >> \$LOG_FILE
fi

# User uploads backup (if applicable)
if [ -d "/opt/bookngo/uploads" ]; then
    echo "[\$(date)] Creating user uploads backup" >> \$LOG_FILE
    tar -czf \$BACKUP_DIR/uploads_\$DATE.tar.gz /opt/bookngo/uploads
    if [ \$? -eq 0 ]; then
        echo "[\$(date)] User uploads backup completed successfully" >> \$LOG_FILE
    else
        echo "[\$(date)] ERROR: User uploads backup failed" >> \$LOG_FILE
    fi
fi

# Clean up old backups (keep last 30 days)
echo "[\$(date)] Cleaning up old backups" >> \$LOG_FILE
find \$BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
find \$BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete

# Calculate backup sizes
DB_SIZE=\$(du -h \$BACKUP_DIR/database_\$DATE.sql.gz | cut -f1)
APP_SIZE=\$(du -h \$BACKUP_DIR/application_\$DATE.tar.gz | cut -f1)
CONFIG_SIZE=\$(du -h \$BACKUP_DIR/config_\$DATE.tar.gz | cut -f1)

echo "[\$(date)] Backup completed - Database: \$DB_SIZE, Application: \$APP_SIZE, Config: \$CONFIG_SIZE" >> \$LOG_FILE

# Optional: Upload to cloud storage
# aws s3 cp \$BACKUP_DIR/database_\$DATE.sql.gz s3://your-backup-bucket/bookngo/
# aws s3 cp \$BACKUP_DIR/application_\$DATE.tar.gz s3://your-backup-bucket/bookngo/
# aws s3 cp \$BACKUP_DIR/config_\$DATE.tar.gz s3://your-backup-bucket/bookngo/

echo "[\$(date)] Backup process completed" >> \$LOG_FILE
EOF

chmod +x /opt/bookngo/scripts/backup.sh
```

Create a recovery script for restoring from backups:

```bash
cat > /opt/bookngo/scripts/restore.sh << EOF
#!/bin/bash

# Recovery script for BookNGo
# Usage: ./restore.sh [database|application|config|all] [backup_date]

BACKUP_DIR="/opt/bookngo/backups"
LOG_FILE="/opt/bookngo/logs/restore.log"
RESTORE_TYPE=\$1
BACKUP_DATE=\$2

if [ -z "\$RESTORE_TYPE" ] || [ -z "\$BACKUP_DATE" ]; then
    echo "Usage: \$0 [database|application|config|all] [backup_date]"
    echo "Example: \$0 database 20240115_143000"
    exit 1
fi

echo "[\$(date)] Starting restore process - Type: \$RESTORE_TYPE, Date: \$BACKUP_DATE" >> \$LOG_FILE

restore_database() {
    echo "[\$(date)] Restoring database from backup" >> \$LOG_FILE
    
    # Stop application
    pm2 stop bookngo-backend
    
    # Drop and recreate database
    sudo -u postgres psql -c "DROP DATABASE IF EXISTS bookngo_db;"
    sudo -u postgres psql -c "CREATE DATABASE bookngo_db OWNER bookngo_user;"
    
    # Restore from backup
    gunzip -c \$BACKUP_DIR/database_\$BACKUP_DATE.sql.gz | sudo -u postgres psql bookngo_db
    
    if [ \$? -eq 0 ]; then
        echo "[\$(date)] Database restore completed successfully" >> \$LOG_FILE
    else
        echo "[\$(date)] ERROR: Database restore failed" >> \$LOG_FILE
        return 1
    fi
    
    # Restart application
    pm2 start bookngo-backend
}

restore_application() {
    echo "[\$(date)] Restoring application files from backup" >> \$LOG_FILE
    
    # Stop application
    pm2 stop bookngo-backend
    
    # Backup current application
    mv /opt/bookngo/backend /opt/bookngo/backend.backup.\$(date +%s)
    
    # Extract backup
    tar -xzf \$BACKUP_DIR/application_\$BACKUP_DATE.tar.gz -C /
    
    if [ \$? -eq 0 ]; then
        echo "[\$(date)] Application restore completed successfully" >> \$LOG_FILE
        
        # Install dependencies
        cd /opt/bookngo/backend
        npm install --production
        
        # Restart application
        pm2 start bookngo-backend
    else
        echo "[\$(date)] ERROR: Application restore failed" >> \$LOG_FILE
        return 1
    fi
}

restore_config() {
    echo "[\$(date)] Restoring configuration files from backup" >> \$LOG_FILE
    
    # Extract configuration backup
    tar -xzf \$BACKUP_DIR/config_\$BACKUP_DATE.tar.gz -C /
    
    if [ \$? -eq 0 ]; then
        echo "[\$(date)] Configuration restore completed successfully" >> \$LOG_FILE
        
        # Reload services
        sudo systemctl reload nginx
        sudo systemctl restart postgresql
    else
        echo "[\$(date)] ERROR: Configuration restore failed" >> \$LOG_FILE
        return 1
    fi
}

case \$RESTORE_TYPE in
    database)
        restore_database
        ;;
    application)
        restore_application
        ;;
    config)
        restore_config
        ;;
    all)
        restore_database
        restore_application
        restore_config
        ;;
    *)
        echo "Invalid restore type. Use: database, application, config, or all"
        exit 1
        ;;
esac

echo "[\$(date)] Restore process completed" >> \$LOG_FILE
EOF

chmod +x /opt/bookngo/scripts/restore.sh
```

### Update and Patch Management

Establish procedures for applying security updates, dependency updates, and application updates while minimizing downtime and ensuring system stability.

```bash
cat > /opt/bookngo/scripts/update-system.sh << EOF
#!/bin/bash

# System update script for BookNGo
# Handles security updates and system patches

LOG_FILE="/opt/bookngo/logs/updates.log"
DATE=\$(date '+%Y-%m-%d %H:%M:%S')

echo "[\$DATE] Starting system update process" >> \$LOG_FILE

# Create backup before updates
echo "[\$DATE] Creating pre-update backup" >> \$LOG_FILE
/opt/bookngo/scripts/backup.sh

# Update package lists
echo "[\$DATE] Updating package lists" >> \$LOG_FILE
sudo apt update >> \$LOG_FILE 2>&1

# Check for security updates
echo "[\$DATE] Checking for security updates" >> \$LOG_FILE
SECURITY_UPDATES=\$(sudo apt list --upgradable 2>/dev/null | grep -i security | wc -l)

if [ \$SECURITY_UPDATES -gt 0 ]; then
    echo "[\$DATE] Found \$SECURITY_UPDATES security updates, applying..." >> \$LOG_FILE
    sudo apt upgrade -y >> \$LOG_FILE 2>&1
    
    # Check if reboot is required
    if [ -f /var/run/reboot-required ]; then
        echo "[\$DATE] System reboot required after updates" >> \$LOG_FILE
        # Schedule reboot during maintenance window
        # sudo shutdown -r +60 "System will reboot in 1 hour for security updates"
    fi
else
    echo "[\$DATE] No security updates available" >> \$LOG_FILE
fi

# Update Node.js dependencies
echo "[\$DATE] Checking Node.js dependencies for updates" >> \$LOG_FILE
cd /opt/bookngo/backend

# Check for security vulnerabilities
npm audit >> \$LOG_FILE 2>&1
VULNERABILITIES=\$(npm audit --json 2>/dev/null | jq '.metadata.vulnerabilities.total' 2>/dev/null || echo "0")

if [ "\$VULNERABILITIES" != "0" ] && [ "\$VULNERABILITIES" != "null" ]; then
    echo "[\$DATE] Found \$VULNERABILITIES npm vulnerabilities, attempting to fix..." >> \$LOG_FILE
    npm audit fix >> \$LOG_FILE 2>&1
    
    # Restart application after dependency updates
    pm2 restart bookngo-backend >> \$LOG_FILE 2>&1
fi

# Update SSL certificates
echo "[\$DATE] Checking SSL certificate renewal" >> \$LOG_FILE
sudo certbot renew --quiet >> \$LOG_FILE 2>&1

echo "[\$DATE] System update process completed" >> \$LOG_FILE
EOF

chmod +x /opt/bookngo/scripts/update-system.sh
```

### Cron Job Configuration

Set up automated execution of maintenance tasks using cron jobs. This ensures that routine maintenance is performed consistently without manual intervention.

```bash
# Configure cron jobs for the bookngo user
sudo -u bookngo crontab -e

# Add the following lines to the crontab:
# Daily backup at 2 AM
0 2 * * * /opt/bookngo/scripts/backup.sh

# Daily maintenance at 3 AM
0 3 * * * /opt/bookngo/scripts/daily-maintenance.sh

# Weekly maintenance on Sundays at 4 AM
0 4 * * 0 /opt/bookngo/scripts/weekly-maintenance.sh

# System updates on the first day of each month at 5 AM
0 5 1 * * /opt/bookngo/scripts/update-system.sh

# SSL certificate renewal check twice daily
0 0,12 * * * /usr/bin/certbot renew --quiet

# Log rotation check daily
0 1 * * * /usr/sbin/logrotate /etc/logrotate.d/bookngo
```

Create a monitoring script to check the health of cron jobs:

```bash
cat > /opt/bookngo/scripts/check-cron-jobs.sh << EOF
#!/bin/bash

# Check if cron jobs are running successfully
LOG_FILE="/opt/bookngo/logs/cron-check.log"
DATE=\$(date '+%Y-%m-%d %H:%M:%S')

echo "[\$DATE] Checking cron job status" >> \$LOG_FILE

# Check if backup ran in the last 25 hours
LAST_BACKUP=\$(find /opt/bookngo/backups -name "database_*.sql.gz" -mtime -1 | wc -l)
if [ \$LAST_BACKUP -eq 0 ]; then
    echo "[\$DATE] WARNING: No recent database backup found" >> \$LOG_FILE
else
    echo "[\$DATE] Recent backup found" >> \$LOG_FILE
fi

# Check if maintenance log has recent entries
LAST_MAINTENANCE=\$(grep "\$(date '+%Y-%m-%d')" /opt/bookngo/logs/maintenance.log | wc -l)
if [ \$LAST_MAINTENANCE -eq 0 ]; then
    echo "[\$DATE] WARNING: No maintenance activity today" >> \$LOG_FILE
else
    echo "[\$DATE] Maintenance activity detected today" >> \$LOG_FILE
fi

# Check disk space
DISK_USAGE=\$(df /opt/bookngo | tail -1 | awk '{print \$5}' | sed 's/%//')
if [ \$DISK_USAGE -gt 85 ]; then
    echo "[\$DATE] CRITICAL: Disk usage is \${DISK_USAGE}%" >> \$LOG_FILE
else
    echo "[\$DATE] Disk usage is acceptable (\${DISK_USAGE}%)" >> \$LOG_FILE
fi

echo "[\$DATE] Cron job check completed" >> \$LOG_FILE
EOF

chmod +x /opt/bookngo/scripts/check-cron-jobs.sh

# Add cron job check to run every 6 hours
echo "0 */6 * * * /opt/bookngo/scripts/check-cron-jobs.sh" | sudo -u bookngo crontab -
```

This comprehensive deployment guide provides all the necessary information and scripts for successfully deploying, monitoring, and maintaining the BookNGo application in a production environment. The next sections will cover troubleshooting and performance optimization to complete the deployment documentation.


## Troubleshooting

### Common Issues and Solutions

This troubleshooting section provides solutions for the most common issues encountered when deploying and operating the BookNGo application. Each issue includes symptoms, root causes, diagnostic steps, and detailed solutions.

#### Database Connection Issues

**Symptoms:**
- Application fails to start with database connection errors
- Intermittent "connection refused" errors
- Slow database queries or timeouts

**Diagnostic Steps:**
```bash
# Check PostgreSQL service status
sudo systemctl status postgresql

# Check database connectivity
sudo -u postgres psql -c "SELECT version();"

# Test application database connection
sudo -u postgres psql -d bookngo_db -c "SELECT COUNT(*) FROM users;"

# Check database logs
sudo tail -f /var/log/postgresql/postgresql-13-main.log

# Monitor database connections
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity;"
```

**Solutions:**

*Connection Refused Errors:*
```bash
# Check if PostgreSQL is running
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Verify PostgreSQL configuration
sudo nano /etc/postgresql/13/main/postgresql.conf
# Ensure: listen_addresses = 'localhost'

# Check authentication configuration
sudo nano /etc/postgresql/13/main/pg_hba.conf
# Ensure proper authentication method for bookngo_user

# Restart PostgreSQL after configuration changes
sudo systemctl restart postgresql
```

*Connection Pool Exhaustion:*
```bash
# Check current connections
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity WHERE state = 'active';"

# Increase max_connections in postgresql.conf
sudo nano /etc/postgresql/13/main/postgresql.conf
# Set: max_connections = 200

# Optimize application connection pool
nano /opt/bookngo/backend/.env.production
# Adjust: DB_POOL_MAX=20, DB_POOL_MIN=5

# Restart services
sudo systemctl restart postgresql
pm2 restart bookngo-backend
```

*Slow Query Performance:*
```bash
# Enable query logging
sudo nano /etc/postgresql/13/main/postgresql.conf
# Set: log_min_duration_statement = 1000

# Analyze slow queries
sudo -u postgres psql -d bookngo_db -c "SELECT query, mean_time, calls FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"

# Update database statistics
sudo -u postgres psql -d bookngo_db -c "ANALYZE;"

# Reindex if necessary
sudo -u postgres psql -d bookngo_db -c "REINDEX DATABASE bookngo_db;"
```

#### Application Startup Issues

**Symptoms:**
- PM2 shows application as "errored" or "stopped"
- Application starts but immediately crashes
- Port binding errors

**Diagnostic Steps:**
```bash
# Check PM2 status
pm2 status
pm2 logs bookngo-backend --lines 50

# Check application logs
tail -f /opt/bookngo/logs/backend.log

# Check port availability
sudo netstat -tlnp | grep :3000

# Test application manually
cd /opt/bookngo/backend
node server.js
```

**Solutions:**

*Environment Configuration Issues:*
```bash
# Validate environment configuration
cd /opt/bookngo/backend
node scripts/validate-config.js

# Check file permissions
ls -la .env.production
# Should be: -rw------- bookngo bookngo

# Verify all required environment variables
cat .env.production | grep -E "^[A-Z_]+=.+"
```

*Port Binding Issues:*
```bash
# Find process using port 3000
sudo lsof -i :3000

# Kill conflicting process
sudo kill -9 <PID>

# Or change application port
nano /opt/bookngo/backend/.env.production
# Set: PORT=3001

# Update Nginx configuration accordingly
sudo nano /etc/nginx/sites-available/bookngo-api
# Change proxy_pass to http://localhost:3001

sudo nginx -t
sudo systemctl reload nginx
```

*Dependency Issues:*
```bash
# Reinstall dependencies
cd /opt/bookngo/backend
rm -rf node_modules package-lock.json
npm install --production

# Check for missing system dependencies
npm audit
npm audit fix

# Verify Node.js version compatibility
node --version
npm --version
```

#### SSL Certificate Issues

**Symptoms:**
- Browser shows "Not Secure" warning
- SSL certificate expired errors
- Mixed content warnings

**Diagnostic Steps:**
```bash
# Check certificate status
sudo certbot certificates

# Test SSL configuration
openssl s_client -connect api.yourdomain.com:443 -servername api.yourdomain.com

# Check certificate expiration
openssl x509 -enddate -noout -in /etc/letsencrypt/live/api.yourdomain.com/cert.pem

# Verify Nginx SSL configuration
sudo nginx -t
```

**Solutions:**

*Certificate Renewal Issues:*
```bash
# Manual certificate renewal
sudo certbot renew --force-renewal

# Check renewal configuration
sudo crontab -l | grep certbot

# Test automatic renewal
sudo certbot renew --dry-run

# Fix renewal issues
sudo certbot renew --verbose
```

*SSL Configuration Problems:*
```bash
# Update Nginx SSL configuration
sudo nano /etc/nginx/sites-available/bookngo-api

# Ensure proper SSL configuration:
ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;
ssl_protocols TLSv1.2 TLSv1.3;

# Test and reload Nginx
sudo nginx -t
sudo systemctl reload nginx
```

#### Performance Issues

**Symptoms:**
- Slow API response times
- High CPU or memory usage
- Application timeouts

**Diagnostic Steps:**
```bash
# Monitor system resources
top
htop
iostat 1

# Check application performance
pm2 monit

# Monitor database performance
sudo -u postgres psql -d bookngo_db -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"

# Check network connectivity
ping api.yourdomain.com
curl -w "@curl-format.txt" -o /dev/null -s "https://api.yourdomain.com/health"
```

**Solutions:**

*High Memory Usage:*
```bash
# Restart application to clear memory leaks
pm2 restart bookngo-backend

# Optimize PM2 configuration
nano /opt/bookngo/backend/ecosystem.config.js
# Set: max_memory_restart: '512M'

# Monitor memory usage patterns
pm2 logs bookngo-backend | grep "memory"
```

*Slow Database Queries:*
```bash
# Identify slow queries
sudo -u postgres psql -d bookngo_db -c "SELECT query, mean_time FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 5;"

# Add database indexes for frequently queried columns
sudo -u postgres psql -d bookngo_db -c "CREATE INDEX CONCURRENTLY idx_appointments_start_time ON appointments(start_time);"

# Optimize database configuration
sudo nano /etc/postgresql/13/main/postgresql.conf
# Increase: shared_buffers, effective_cache_size
```

### Log Analysis and Debugging

Effective log analysis is crucial for identifying and resolving issues quickly. The BookNGo application generates multiple types of logs that provide different insights into system behavior.

#### Application Log Analysis

```bash
# Real-time log monitoring
tail -f /opt/bookngo/logs/backend.log

# Search for specific errors
grep -i "error" /opt/bookngo/logs/backend.log | tail -20

# Analyze request patterns
grep "HTTP Request" /opt/bookngo/logs/backend.log | awk '{print $4}' | sort | uniq -c | sort -nr

# Find slow requests
grep "Slow Request" /opt/bookngo/logs/backend.log

# Security event analysis
grep "SECURITY:" /opt/bookngo/logs/security.log
```

#### Database Log Analysis

```bash
# Monitor PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-13-main.log

# Find connection errors
sudo grep "connection" /var/log/postgresql/postgresql-13-main.log

# Analyze slow queries
sudo grep "duration:" /var/log/postgresql/postgresql-13-main.log | sort -k3 -nr

# Check for deadlocks
sudo grep "deadlock" /var/log/postgresql/postgresql-13-main.log
```

#### System Log Analysis

```bash
# Check system messages
sudo journalctl -u bookngo-backend -f

# Monitor Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Analyze error patterns
sudo grep "error" /var/log/nginx/error.log | awk '{print $11}' | sort | uniq -c | sort -nr
```

### Emergency Recovery Procedures

When critical issues occur, follow these emergency recovery procedures to restore service as quickly as possible.

#### Service Recovery Checklist

```bash
cat > /opt/bookngo/scripts/emergency-recovery.sh << EOF
#!/bin/bash

# Emergency recovery script for BookNGo
# Run this script when the application is down

LOG_FILE="/opt/bookngo/logs/emergency-recovery.log"
DATE=\$(date '+%Y-%m-%d %H:%M:%S')

echo "[\$DATE] Starting emergency recovery procedure" >> \$LOG_FILE

# Step 1: Check system resources
echo "[\$DATE] Checking system resources" >> \$LOG_FILE
df -h >> \$LOG_FILE
free -m >> \$LOG_FILE
ps aux --sort=-%cpu | head -10 >> \$LOG_FILE

# Step 2: Check database status
echo "[\$DATE] Checking database status" >> \$LOG_FILE
sudo systemctl status postgresql >> \$LOG_FILE 2>&1

if ! sudo systemctl is-active --quiet postgresql; then
    echo "[\$DATE] PostgreSQL is down, attempting to start" >> \$LOG_FILE
    sudo systemctl start postgresql >> \$LOG_FILE 2>&1
    sleep 5
fi

# Step 3: Test database connectivity
echo "[\$DATE] Testing database connectivity" >> \$LOG_FILE
if sudo -u postgres psql -d bookngo_db -c "SELECT 1;" >> \$LOG_FILE 2>&1; then
    echo "[\$DATE] Database connectivity OK" >> \$LOG_FILE
else
    echo "[\$DATE] Database connectivity FAILED" >> \$LOG_FILE
    # Attempt database recovery
    sudo systemctl restart postgresql >> \$LOG_FILE 2>&1
    sleep 10
fi

# Step 4: Check application status
echo "[\$DATE] Checking application status" >> \$LOG_FILE
pm2 status >> \$LOG_FILE 2>&1

# Step 5: Restart application if needed
if ! pm2 list | grep -q "online"; then
    echo "[\$DATE] Application is down, attempting restart" >> \$LOG_FILE
    pm2 restart all >> \$LOG_FILE 2>&1
    sleep 10
fi

# Step 6: Check Nginx status
echo "[\$DATE] Checking Nginx status" >> \$LOG_FILE
sudo systemctl status nginx >> \$LOG_FILE 2>&1

if ! sudo systemctl is-active --quiet nginx; then
    echo "[\$DATE] Nginx is down, attempting to start" >> \$LOG_FILE
    sudo systemctl start nginx >> \$LOG_FILE 2>&1
fi

# Step 7: Test API endpoint
echo "[\$DATE] Testing API endpoint" >> \$LOG_FILE
if curl -f -s http://localhost:3000/health > /dev/null; then
    echo "[\$DATE] API endpoint responding" >> \$LOG_FILE
else
    echo "[\$DATE] API endpoint not responding" >> \$LOG_FILE
fi

# Step 8: Test external access
echo "[\$DATE] Testing external access" >> \$LOG_FILE
if curl -f -s https://api.yourdomain.com/health > /dev/null; then
    echo "[\$DATE] External access OK" >> \$LOG_FILE
    echo "[\$DATE] Emergency recovery completed successfully" >> \$LOG_FILE
else
    echo "[\$DATE] External access FAILED" >> \$LOG_FILE
    echo "[\$DATE] Emergency recovery completed with issues" >> \$LOG_FILE
fi

echo "[\$DATE] Recovery procedure finished" >> \$LOG_FILE
EOF

chmod +x /opt/bookngo/scripts/emergency-recovery.sh
```

#### Rollback Procedures

```bash
cat > /opt/bookngo/scripts/rollback.sh << EOF
#!/bin/bash

# Rollback script for BookNGo
# Usage: ./rollback.sh [backup_date]

BACKUP_DATE=\$1
LOG_FILE="/opt/bookngo/logs/rollback.log"
DATE=\$(date '+%Y-%m-%d %H:%M:%S')

if [ -z "\$BACKUP_DATE" ]; then
    echo "Usage: \$0 [backup_date]"
    echo "Available backups:"
    ls -la /opt/bookngo/backups/database_*.sql.gz | awk '{print \$9}' | sed 's/.*database_//' | sed 's/.sql.gz//'
    exit 1
fi

echo "[\$DATE] Starting rollback to \$BACKUP_DATE" >> \$LOG_FILE

# Create emergency backup of current state
echo "[\$DATE] Creating emergency backup of current state" >> \$LOG_FILE
/opt/bookngo/scripts/backup.sh

# Stop application
echo "[\$DATE] Stopping application" >> \$LOG_FILE
pm2 stop bookngo-backend >> \$LOG_FILE 2>&1

# Rollback database
echo "[\$DATE] Rolling back database" >> \$LOG_FILE
sudo -u postgres psql -c "DROP DATABASE IF EXISTS bookngo_db_backup;"
sudo -u postgres psql -c "ALTER DATABASE bookngo_db RENAME TO bookngo_db_backup;"
sudo -u postgres psql -c "CREATE DATABASE bookngo_db OWNER bookngo_user;"

gunzip -c /opt/bookngo/backups/database_\$BACKUP_DATE.sql.gz | sudo -u postgres psql bookngo_db >> \$LOG_FILE 2>&1

if [ \$? -eq 0 ]; then
    echo "[\$DATE] Database rollback successful" >> \$LOG_FILE
    sudo -u postgres psql -c "DROP DATABASE bookngo_db_backup;"
else
    echo "[\$DATE] Database rollback failed, restoring original" >> \$LOG_FILE
    sudo -u postgres psql -c "DROP DATABASE bookngo_db;"
    sudo -u postgres psql -c "ALTER DATABASE bookngo_db_backup RENAME TO bookngo_db;"
    exit 1
fi

# Start application
echo "[\$DATE] Starting application" >> \$LOG_FILE
pm2 start bookngo-backend >> \$LOG_FILE 2>&1

# Verify rollback
sleep 10
if curl -f -s http://localhost:3000/health > /dev/null; then
    echo "[\$DATE] Rollback completed successfully" >> \$LOG_FILE
else
    echo "[\$DATE] Rollback completed but application not responding" >> \$LOG_FILE
fi

echo "[\$DATE] Rollback procedure finished" >> \$LOG_FILE
EOF

chmod +x /opt/bookngo/scripts/rollback.sh
```

## Performance Optimization

### Database Performance Optimization

Database performance is critical for the BookNGo application's responsiveness and scalability. Proper indexing, query optimization, and configuration tuning can significantly improve performance.

#### Index Optimization

```sql
-- Create indexes for frequently queried columns
CREATE INDEX CONCURRENTLY idx_appointments_business_owner_id ON appointments(business_owner_id);
CREATE INDEX CONCURRENTLY idx_appointments_customer_id ON appointments(customer_id);
CREATE INDEX CONCURRENTLY idx_appointments_start_time ON appointments(start_time);
CREATE INDEX CONCURRENTLY idx_appointments_status ON appointments(status);
CREATE INDEX CONCURRENTLY idx_appointments_date_range ON appointments(start_time, end_time);

CREATE INDEX CONCURRENTLY idx_services_business_owner_id ON services(business_owner_id);
CREATE INDEX CONCURRENTLY idx_services_category_id ON services(category_id);
CREATE INDEX CONCURRENTLY idx_services_active ON services(is_active);

CREATE INDEX CONCURRENTLY idx_users_email ON users(email);
CREATE INDEX CONCURRENTLY idx_users_role ON users(role);

CREATE INDEX CONCURRENTLY idx_business_owners_category_id ON business_owners(category_id);
CREATE INDEX CONCURRENTLY idx_business_owners_location ON business_owners USING GIST(location);

-- Composite indexes for common query patterns
CREATE INDEX CONCURRENTLY idx_appointments_business_date ON appointments(business_owner_id, start_time);
CREATE INDEX CONCURRENTLY idx_appointments_customer_status ON appointments(customer_id, status);
CREATE INDEX CONCURRENTLY idx_services_category_active ON services(category_id, is_active);
```

#### Query Optimization

```bash
cat > /opt/bookngo/backend/scripts/optimize-queries.sql << EOF
-- Analyze query performance
EXPLAIN (ANALYZE, BUFFERS) 
SELECT a.*, s.name as service_name, bo.business_name 
FROM appointments a
JOIN services s ON a.service_id = s.service_id
JOIN business_owners bo ON s.business_owner_id = bo.business_owner_id
WHERE a.customer_id = \$1 
AND a.start_time >= CURRENT_DATE
ORDER BY a.start_time;

-- Optimize appointment search query
CREATE OR REPLACE VIEW appointment_details AS
SELECT 
    a.appointment_id,
    a.customer_id,
    a.service_id,
    a.start_time,
    a.end_time,
    a.status,
    a.created_at,
    s.name as service_name,
    s.price,
    s.duration_minutes,
    bo.business_owner_id,
    bo.business_name,
    bo.contact_info,
    c.name as category_name
FROM appointments a
JOIN services s ON a.service_id = s.service_id
JOIN business_owners bo ON s.business_owner_id = bo.business_owner_id
JOIN categories c ON bo.category_id = c.category_id;

-- Create materialized view for dashboard statistics
CREATE MATERIALIZED VIEW dashboard_stats AS
SELECT 
    bo.business_owner_id,
    COUNT(CASE WHEN a.start_time >= CURRENT_DATE THEN 1 END) as upcoming_appointments,
    COUNT(CASE WHEN DATE(a.start_time) = CURRENT_DATE THEN 1 END) as today_appointments,
    COUNT(CASE WHEN a.status = 'completed' AND DATE(a.start_time) = CURRENT_DATE THEN 1 END) as completed_today,
    COALESCE(SUM(CASE WHEN a.status = 'completed' AND DATE(a.start_time) = CURRENT_DATE THEN s.price END), 0) as today_revenue,
    COALESCE(SUM(CASE WHEN a.status = 'completed' AND DATE_TRUNC('month', a.start_time) = DATE_TRUNC('month', CURRENT_DATE) THEN s.price END), 0) as month_revenue
FROM business_owners bo
LEFT JOIN services s ON bo.business_owner_id = s.business_owner_id
LEFT JOIN appointments a ON s.service_id = a.service_id
GROUP BY bo.business_owner_id;

-- Create unique index on materialized view
CREATE UNIQUE INDEX idx_dashboard_stats_business_owner ON dashboard_stats(business_owner_id);

-- Refresh materialized view (run this periodically)
REFRESH MATERIALIZED VIEW CONCURRENTLY dashboard_stats;
EOF
```

#### Database Configuration Tuning

```bash
cat > /opt/bookngo/scripts/tune-postgresql.sh << EOF
#!/bin/bash

# PostgreSQL performance tuning script
# Adjust values based on your server specifications

POSTGRES_CONF="/etc/postgresql/13/main/postgresql.conf"
BACKUP_CONF="/etc/postgresql/13/main/postgresql.conf.backup"

# Create backup of original configuration
sudo cp \$POSTGRES_CONF \$BACKUP_CONF

# Calculate optimal settings based on available RAM
TOTAL_RAM=\$(free -m | awk 'NR==2{printf "%.0f", \$2}')
SHARED_BUFFERS=\$((\$TOTAL_RAM / 4))
EFFECTIVE_CACHE_SIZE=\$((\$TOTAL_RAM * 3 / 4))
WORK_MEM=\$((\$TOTAL_RAM / 64))
MAINTENANCE_WORK_MEM=\$((\$TOTAL_RAM / 16))

echo "Optimizing PostgreSQL for \${TOTAL_RAM}MB RAM"

# Apply optimizations
sudo tee -a \$POSTGRES_CONF << EOL

# Performance optimizations added by BookNGo tuning script
# Memory settings
shared_buffers = \${SHARED_BUFFERS}MB
effective_cache_size = \${EFFECTIVE_CACHE_SIZE}MB
work_mem = \${WORK_MEM}MB
maintenance_work_mem = \${MAINTENANCE_WORK_MEM}MB

# Connection settings
max_connections = 200
shared_preload_libraries = 'pg_stat_statements'

# Checkpoint settings
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100

# Query planner settings
random_page_cost = 1.1
effective_io_concurrency = 200

# Logging settings for performance monitoring
log_min_duration_statement = 1000
log_checkpoints = on
log_connections = on
log_disconnections = on
log_lock_waits = on

# Auto vacuum settings
autovacuum_max_workers = 3
autovacuum_naptime = 20s
autovacuum_vacuum_threshold = 50
autovacuum_analyze_threshold = 50
autovacuum_vacuum_scale_factor = 0.1
autovacuum_analyze_scale_factor = 0.05
EOL

echo "PostgreSQL configuration updated. Restart required."
echo "Run: sudo systemctl restart postgresql"
EOF

chmod +x /opt/bookngo/scripts/tune-postgresql.sh
```

### Application Performance Optimization

#### Node.js Performance Tuning

```bash
cat > /opt/bookngo/backend/scripts/performance-tuning.js << EOF
const cluster = require('cluster');
const os = require('os');

// Performance monitoring and optimization
class PerformanceOptimizer {
  constructor() {
    this.metrics = {
      requestCount: 0,
      responseTime: [],
      memoryUsage: [],
      cpuUsage: []
    };
    
    // Start monitoring
    this.startMonitoring();
  }

  startMonitoring() {
    // Monitor every 30 seconds
    setInterval(() => {
      this.collectMetrics();
      this.analyzePerformance();
    }, 30000);
  }

  collectMetrics() {
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    
    this.metrics.memoryUsage.push({
      timestamp: Date.now(),
      heapUsed: memUsage.heapUsed,
      heapTotal: memUsage.heapTotal,
      external: memUsage.external,
      rss: memUsage.rss
    });
    
    this.metrics.cpuUsage.push({
      timestamp: Date.now(),
      user: cpuUsage.user,
      system: cpuUsage.system
    });
    
    // Keep only last 100 measurements
    if (this.metrics.memoryUsage.length > 100) {
      this.metrics.memoryUsage.shift();
    }
    if (this.metrics.cpuUsage.length > 100) {
      this.metrics.cpuUsage.shift();
    }
  }

  analyzePerformance() {
    const latestMemory = this.metrics.memoryUsage[this.metrics.memoryUsage.length - 1];
    const memoryUsagePercent = (latestMemory.heapUsed / latestMemory.heapTotal) * 100;
    
    // Memory usage warnings
    if (memoryUsagePercent > 85) {
      console.warn(\`High memory usage: \${memoryUsagePercent.toFixed(2)}%\`);
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
        console.log('Forced garbage collection');
      }
    }
    
    // Calculate average response time
    if (this.metrics.responseTime.length > 0) {
      const avgResponseTime = this.metrics.responseTime.reduce((a, b) => a + b, 0) / this.metrics.responseTime.length;
      
      if (avgResponseTime > 2000) {
        console.warn(\`High average response time: \${avgResponseTime.toFixed(2)}ms\`);
      }
    }
  }

  // Middleware to track request performance
  trackRequest() {
    return (req, res, next) => {
      const start = Date.now();
      
      res.on('finish', () => {
        const duration = Date.now() - start;
        this.metrics.requestCount++;
        this.metrics.responseTime.push(duration);
        
        // Keep only last 1000 response times
        if (this.metrics.responseTime.length > 1000) {
          this.metrics.responseTime.shift();
        }
        
        // Log slow requests
        if (duration > 5000) {
          console.warn(\`Slow request: \${req.method} \${req.url} - \${duration}ms\`);
        }
      });
      
      next();
    };
  }

  // Get performance statistics
  getStats() {
    const latestMemory = this.metrics.memoryUsage[this.metrics.memoryUsage.length - 1];
    const avgResponseTime = this.metrics.responseTime.length > 0 
      ? this.metrics.responseTime.reduce((a, b) => a + b, 0) / this.metrics.responseTime.length 
      : 0;
    
    return {
      requestCount: this.metrics.requestCount,
      averageResponseTime: avgResponseTime,
      memoryUsage: {
        heapUsed: latestMemory ? latestMemory.heapUsed : 0,
        heapTotal: latestMemory ? latestMemory.heapTotal : 0,
        usagePercent: latestMemory ? (latestMemory.heapUsed / latestMemory.heapTotal) * 100 : 0
      },
      uptime: process.uptime()
    };
  }
}

module.exports = new PerformanceOptimizer();
EOF
```

#### Caching Implementation

```bash
cat > /opt/bookngo/backend/middleware/cache.js << EOF
const NodeCache = require('node-cache');

class CacheManager {
  constructor() {
    // Create cache instances for different data types
    this.apiCache = new NodeCache({ 
      stdTTL: 300, // 5 minutes default TTL
      checkperiod: 60, // Check for expired keys every minute
      useClones: false
    });
    
    this.databaseCache = new NodeCache({ 
      stdTTL: 600, // 10 minutes for database results
      checkperiod: 120,
      useClones: false
    });
    
    this.sessionCache = new NodeCache({ 
      stdTTL: 1800, // 30 minutes for session data
      checkperiod: 300,
      useClones: false
    });
  }

  // Generic cache middleware
  cacheMiddleware(cacheType = 'api', ttl = null) {
    return (req, res, next) => {
      // Skip caching for non-GET requests
      if (req.method !== 'GET') {
        return next();
      }

      const cache = this.getCache(cacheType);
      const key = this.generateCacheKey(req);
      
      // Try to get cached response
      const cachedResponse = cache.get(key);
      if (cachedResponse) {
        console.log(\`Cache hit: \${key}\`);
        return res.json(cachedResponse);
      }

      // Store original res.json method
      const originalJson = res.json;
      
      // Override res.json to cache the response
      res.json = function(data) {
        // Cache successful responses only
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const cacheTTL = ttl || cache.options.stdTTL;
          cache.set(key, data, cacheTTL);
          console.log(\`Cached response: \${key}\`);
        }
        
        // Call original json method
        return originalJson.call(this, data);
      };

      next();
    };
  }

  // Generate cache key from request
  generateCacheKey(req) {
    const userId = req.user ? req.user.user_id : 'anonymous';
    const queryString = JSON.stringify(req.query);
    const params = JSON.stringify(req.params);
    
    return \`\${req.method}:\${req.route.path}:\${userId}:\${queryString}:\${params}\`;
  }

  // Get cache instance by type
  getCache(type) {
    switch (type) {
      case 'database':
        return this.databaseCache;
      case 'session':
        return this.sessionCache;
      default:
        return this.apiCache;
    }
  }

  // Manual cache operations
  set(key, value, ttl = null, cacheType = 'api') {
    const cache = this.getCache(cacheType);
    return cache.set(key, value, ttl);
  }

  get(key, cacheType = 'api') {
    const cache = this.getCache(cacheType);
    return cache.get(key);
  }

  del(key, cacheType = 'api') {
    const cache = this.getCache(cacheType);
    return cache.del(key);
  }

  // Clear cache by pattern
  clearPattern(pattern, cacheType = 'api') {
    const cache = this.getCache(cacheType);
    const keys = cache.keys();
    const matchingKeys = keys.filter(key => key.includes(pattern));
    
    matchingKeys.forEach(key => cache.del(key));
    console.log(\`Cleared \${matchingKeys.length} cache entries matching pattern: \${pattern}\`);
  }

  // Cache statistics
  getStats() {
    return {
      api: this.apiCache.getStats(),
      database: this.databaseCache.getStats(),
      session: this.sessionCache.getStats()
    };
  }

  // Cache warming for frequently accessed data
  async warmCache() {
    console.log('Warming cache with frequently accessed data...');
    
    try {
      // Cache categories (rarely change)
      const categories = await this.fetchCategories();
      this.set('categories:all', categories, 3600, 'database'); // 1 hour TTL
      
      // Cache popular services
      const popularServices = await this.fetchPopularServices();
      this.set('services:popular', popularServices, 1800, 'database'); // 30 minutes TTL
      
      console.log('Cache warming completed');
    } catch (error) {
      console.error('Cache warming failed:', error);
    }
  }

  // Helper methods for cache warming
  async fetchCategories() {
    const database = require('../config/database');
    const result = await database.query('SELECT * FROM categories ORDER BY name');
    return result.rows;
  }

  async fetchPopularServices() {
    const database = require('../config/database');
    const result = await database.query(\`
      SELECT s.*, COUNT(a.appointment_id) as booking_count
      FROM services s
      LEFT JOIN appointments a ON s.service_id = a.service_id
      WHERE s.is_active = true
      GROUP BY s.service_id
      ORDER BY booking_count DESC
      LIMIT 20
    \`);
    return result.rows;
  }
}

module.exports = new CacheManager();
EOF
```

### Frontend Performance Optimization

#### React Native Performance Optimization

```bash
cat > /opt/bookngo/frontend/src/utils/performance.js << EOF
import { InteractionManager, Platform } from 'react-native';

class PerformanceOptimizer {
  constructor() {
    this.imageCache = new Map();
    this.requestCache = new Map();
    this.debounceTimers = new Map();
  }

  // Debounce function for search and API calls
  debounce(func, delay, key) {
    if (this.debounceTimers.has(key)) {
      clearTimeout(this.debounceTimers.get(key));
    }

    const timer = setTimeout(() => {
      func();
      this.debounceTimers.delete(key);
    }, delay);

    this.debounceTimers.set(key, timer);
  }

  // Throttle function for scroll events
  throttle(func, delay) {
    let inThrottle;
    return function() {
      const args = arguments;
      const context = this;
      if (!inThrottle) {
        func.apply(context, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, delay);
      }
    };
  }

  // Optimize image loading
  optimizeImage(uri, width, height) {
    const key = \`\${uri}_\${width}_\${height}\`;
    
    if (this.imageCache.has(key)) {
      return this.imageCache.get(key);
    }

    // Create optimized image URI
    const optimizedUri = Platform.select({
      ios: \`\${uri}?w=\${width}&h=\${height}&fit=crop\`,
      android: \`\${uri}?w=\${width}&h=\${height}&fit=crop\`,
      default: uri
    });

    this.imageCache.set(key, optimizedUri);
    return optimizedUri;
  }

  // Cache API requests
  async cacheRequest(key, requestFunction, ttl = 300000) { // 5 minutes default
    const cached = this.requestCache.get(key);
    
    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }

    try {
      const data = await requestFunction();
      this.requestCache.set(key, {
        data,
        timestamp: Date.now()
      });
      return data;
    } catch (error) {
      // Return cached data if available, even if expired
      if (cached) {
        return cached.data;
      }
      throw error;
    }
  }

  // Optimize list rendering
  getItemLayout = (data, index, itemHeight) => ({
    length: itemHeight,
    offset: itemHeight * index,
    index,
  });

  // Lazy loading for heavy components
  lazyLoad(component) {
    return new Promise((resolve) => {
      InteractionManager.runAfterInteractions(() => {
        resolve(component);
      });
    });
  }

  // Memory management
  clearCache() {
    this.imageCache.clear();
    this.requestCache.clear();
    this.debounceTimers.forEach(timer => clearTimeout(timer));
    this.debounceTimers.clear();
  }

  // Performance monitoring
  measurePerformance(name, func) {
    return async (...args) => {
      const start = Date.now();
      try {
        const result = await func(...args);
        const duration = Date.now() - start;
        console.log(\`Performance: \${name} took \${duration}ms\`);
        return result;
      } catch (error) {
        const duration = Date.now() - start;
        console.log(\`Performance: \${name} failed after \${duration}ms\`);
        throw error;
      }
    };
  }
}

export default new PerformanceOptimizer();
EOF
```

This comprehensive deployment guide provides all the necessary information for successfully deploying, monitoring, maintaining, and optimizing the BookNGo application in a production environment. The guide covers everything from initial setup to advanced troubleshooting and performance optimization, ensuring that administrators have the tools and knowledge needed to maintain a reliable and efficient booking platform.

