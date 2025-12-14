#!/bin/bash

# BookNGo Automated Deployment Script
# Version: 1.0
# Author: Manus AI

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="bookngo"
PROJECT_DIR="/opt/bookngo"
BACKUP_DIR="/opt/bookngo/backups"
LOG_FILE="/opt/bookngo/logs/deployment.log"
DB_NAME="bookngo_db"
DB_USER="bookngo_user"
DOMAIN="yourdomain.com"
API_DOMAIN="api.yourdomain.com"

# Functions
log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $1${NC}"
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR] $1${NC}"
    echo "[ERROR] $1" >> "$LOG_FILE"
    exit 1
}

warning() {
    echo -e "${YELLOW}[WARNING] $1${NC}"
    echo "[WARNING] $1" >> "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[INFO] $1${NC}"
    echo "[INFO] $1" >> "$LOG_FILE"
}

# Check if running as root
check_root() {
    if [[ $EUID -eq 0 ]]; then
        error "This script should not be run as root. Please run as a regular user with sudo privileges."
    fi
}

# Check system requirements
check_requirements() {
    log "Checking system requirements..."
    
    # Check Ubuntu version
    if ! grep -q "Ubuntu" /etc/os-release; then
        error "This script is designed for Ubuntu. Please check compatibility."
    fi
    
    # Check if required commands exist
    local required_commands=("curl" "wget" "git" "sudo")
    for cmd in "${required_commands[@]}"; do
        if ! command -v "$cmd" &> /dev/null; then
            error "Required command '$cmd' is not installed."
        fi
    done
    
    log "System requirements check passed."
}

# Install system dependencies
install_dependencies() {
    log "Installing system dependencies..."
    
    # Update package list
    sudo apt update
    
    # Install required packages
    sudo apt install -y \
        curl \
        wget \
        git \
        nginx \
        postgresql \
        postgresql-contrib \
        certbot \
        python3-certbot-nginx \
        ufw \
        htop \
        unzip
    
    log "System dependencies installed successfully."
}

# Install Node.js
install_nodejs() {
    log "Installing Node.js..."
    
    # Install Node.js 18.x
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    
    # Install PM2 globally
    sudo npm install -g pm2
    
    # Verify installation
    node_version=$(node --version)
    npm_version=$(npm --version)
    pm2_version=$(pm2 --version)
    
    log "Node.js $node_version, npm $npm_version, PM2 $pm2_version installed successfully."
}

# Setup PostgreSQL
setup_database() {
    log "Setting up PostgreSQL database..."
    
    # Start PostgreSQL service
    sudo systemctl start postgresql
    sudo systemctl enable postgresql
    
    # Create database user
    sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD 'secure_password_here';"
    sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
    sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"
    
    log "PostgreSQL database setup completed."
}

# Create project directories
create_directories() {
    log "Creating project directories..."
    
    sudo mkdir -p "$PROJECT_DIR"
    sudo mkdir -p "$PROJECT_DIR/backend"
    sudo mkdir -p "$PROJECT_DIR/frontend"
    sudo mkdir -p "$PROJECT_DIR/logs"
    sudo mkdir -p "$BACKUP_DIR"
    
    # Set ownership
    sudo chown -R $USER:$USER "$PROJECT_DIR"
    
    log "Project directories created."
}

# Deploy backend
deploy_backend() {
    log "Deploying backend application..."
    
    # Copy backend files
    cp -r backend/* "$PROJECT_DIR/backend/"
    
    # Install dependencies
    cd "$PROJECT_DIR/backend"
    npm install --production
    
    # Create environment file
    cat > .env.production << EOF
NODE_ENV=production
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=$DB_NAME
DB_USER=$DB_USER
DB_PASSWORD=secure_password_here
JWT_SECRET=$(openssl rand -base64 32)
JWT_REFRESH_SECRET=$(openssl rand -base64 32)
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGIN=https://$DOMAIN
LOG_LEVEL=info
EOF
    
    # Set file permissions
    chmod 600 .env.production
    
    # Run database setup
    node scripts/setup-database.js
    
    # Start application with PM2
    pm2 start ecosystem.config.js --env production
    pm2 save
    pm2 startup
    
    log "Backend deployment completed."
}

# Configure Nginx
configure_nginx() {
    log "Configuring Nginx..."
    
    # Create Nginx configuration for API
    sudo tee /etc/nginx/sites-available/bookngo-api << EOF
server {
    listen 80;
    server_name $API_DOMAIN;
    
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
    }
}
EOF
    
    # Enable site
    sudo ln -sf /etc/nginx/sites-available/bookngo-api /etc/nginx/sites-enabled/
    
    # Test Nginx configuration
    sudo nginx -t
    
    # Restart Nginx
    sudo systemctl restart nginx
    
    log "Nginx configuration completed."
}

# Setup SSL certificates
setup_ssl() {
    log "Setting up SSL certificates..."
    
    # Get SSL certificate for API domain
    sudo certbot --nginx -d "$API_DOMAIN" --non-interactive --agree-tos --email admin@$DOMAIN
    
    log "SSL certificates setup completed."
}

# Configure firewall
configure_firewall() {
    log "Configuring firewall..."
    
    # Reset UFW to defaults
    sudo ufw --force reset
    
    # Set default policies
    sudo ufw default deny incoming
    sudo ufw default allow outgoing
    
    # Allow SSH
    sudo ufw allow ssh
    
    # Allow HTTP and HTTPS
    sudo ufw allow 'Nginx Full'
    
    # Enable firewall
    sudo ufw --force enable
    
    log "Firewall configuration completed."
}

# Setup monitoring
setup_monitoring() {
    log "Setting up monitoring..."
    
    # Create monitoring script
    cat > "$PROJECT_DIR/scripts/monitor.sh" << 'EOF'
#!/bin/bash

# Simple monitoring script
LOG_FILE="/opt/bookngo/logs/monitor.log"

# Check if application is running
if ! pm2 list | grep -q "online"; then
    echo "[$(date)] Application is down, attempting restart" >> "$LOG_FILE"
    pm2 restart all
fi

# Check database connectivity
if ! sudo -u postgres psql -d bookngo_db -c "SELECT 1;" > /dev/null 2>&1; then
    echo "[$(date)] Database connectivity issue detected" >> "$LOG_FILE"
fi

# Check disk space
DISK_USAGE=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -gt 80 ]; then
    echo "[$(date)] High disk usage: ${DISK_USAGE}%" >> "$LOG_FILE"
fi
EOF
    
    chmod +x "$PROJECT_DIR/scripts/monitor.sh"
    
    # Add to crontab
    (crontab -l 2>/dev/null; echo "*/5 * * * * $PROJECT_DIR/scripts/monitor.sh") | crontab -
    
    log "Monitoring setup completed."
}

# Setup backup
setup_backup() {
    log "Setting up backup procedures..."
    
    # Create backup script
    cat > "$PROJECT_DIR/scripts/backup.sh" << EOF
#!/bin/bash

BACKUP_DIR="$BACKUP_DIR"
DATE=\$(date +%Y%m%d_%H%M%S)

# Database backup
sudo -u postgres pg_dump $DB_NAME | gzip > "\$BACKUP_DIR/database_\$DATE.sql.gz"

# Application backup
tar -czf "\$BACKUP_DIR/application_\$DATE.tar.gz" -C "$PROJECT_DIR" backend

# Clean old backups (keep 7 days)
find "\$BACKUP_DIR" -name "*.gz" -mtime +7 -delete

echo "Backup completed: \$DATE"
EOF
    
    chmod +x "$PROJECT_DIR/scripts/backup.sh"
    
    # Add to crontab for daily backup
    (crontab -l 2>/dev/null; echo "0 2 * * * $PROJECT_DIR/scripts/backup.sh") | crontab -
    
    log "Backup setup completed."
}

# Verify deployment
verify_deployment() {
    log "Verifying deployment..."
    
    # Check if application is running
    if pm2 list | grep -q "online"; then
        log "✓ Application is running"
    else
        error "✗ Application is not running"
    fi
    
    # Check database connectivity
    if sudo -u postgres psql -d "$DB_NAME" -c "SELECT 1;" > /dev/null 2>&1; then
        log "✓ Database is accessible"
    else
        error "✗ Database is not accessible"
    fi
    
    # Check Nginx status
    if sudo systemctl is-active --quiet nginx; then
        log "✓ Nginx is running"
    else
        error "✗ Nginx is not running"
    fi
    
    # Check API endpoint
    if curl -f -s "http://localhost:3000/health" > /dev/null; then
        log "✓ API endpoint is responding"
    else
        warning "✗ API endpoint is not responding"
    fi
    
    log "Deployment verification completed."
}

# Main deployment function
main() {
    log "Starting BookNGo deployment..."
    
    # Create log directory
    mkdir -p "$(dirname "$LOG_FILE")"
    
    # Run deployment steps
    check_root
    check_requirements
    install_dependencies
    install_nodejs
    setup_database
    create_directories
    deploy_backend
    configure_nginx
    setup_ssl
    configure_firewall
    setup_monitoring
    setup_backup
    verify_deployment
    
    log "BookNGo deployment completed successfully!"
    
    echo ""
    echo -e "${GREEN}🎉 Deployment Complete! 🎉${NC}"
    echo ""
    echo -e "${BLUE}Next Steps:${NC}"
    echo "1. Update DNS records to point $API_DOMAIN to this server"
    echo "2. Test the API at https://$API_DOMAIN/health"
    echo "3. Deploy the frontend application"
    echo "4. Configure monitoring and alerting"
    echo "5. Set up user accounts and start onboarding"
    echo ""
    echo -e "${BLUE}Important Files:${NC}"
    echo "- Application: $PROJECT_DIR/backend"
    echo "- Logs: $PROJECT_DIR/logs"
    echo "- Backups: $BACKUP_DIR"
    echo "- Environment: $PROJECT_DIR/backend/.env.production"
    echo ""
    echo -e "${YELLOW}Remember to:${NC}"
    echo "- Change default database password"
    echo "- Update environment variables as needed"
    echo "- Review security settings"
    echo "- Set up monitoring alerts"
    echo ""
}

# Run main function
main "$@"

