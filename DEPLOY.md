# Ojiva AI Dashboard — Deployment Guide

## First Time Setup on AWS (Gokul to run these)

### 1. Install Docker on the AWS server
```bash
sudo apt update && sudo apt install -y docker.io docker-compose-plugin
sudo usermod -aG docker $USER
# Log out and back in
```

### 2. Upload the project to server
```bash
# From your local machine (or use Git)
scp -r ojiva-dashboard/ ubuntu@YOUR_AWS_IP:/home/ubuntu/
```

### 3. Set environment variables
```bash
cd /home/ubuntu/ojiva-dashboard
cp .env.example .env
nano .env
# Fill in: DB_PASSWORD and JWT_SECRET (use strong values)
```

Generate a strong JWT_SECRET:
```bash
openssl rand -hex 64
```

### 4. Create the admin user password hash
Run this once to get the bcrypt hash for Vinay's password:
```bash
node -e "const b=require('bcryptjs'); b.hash('YourPassword123', 10).then(h => console.log(h));"
```
Then update the INSERT in schema.sql with that hash before running step 5.

### 5. Start the app
```bash
docker compose up -d --build
```

The app will be live at: `http://YOUR_AWS_IP`

### 6. Check logs if anything fails
```bash
docker compose logs backend
docker compose logs db
```

---

## Daily Operations

**Restart the app:**
```bash
docker compose restart
```

**View logs:**
```bash
docker compose logs -f backend
```

**Stop:**
```bash
docker compose down
```

**Backup database:**
```bash
docker exec ojiva_db pg_dump -U ojiva_user ojiva_dashboard > backup_$(date +%Y%m%d).sql
```

---

## First Login

- URL: `http://YOUR_AWS_IP`
- Email: `vinay@ojiva.ai`
- Password: whatever you set in step 4

**Change password immediately** after first login via the profile settings.

---

## Setting Up Custom Domain (Optional)

If you want `dashboard.ojiva.ai`:
1. Add an A record in your DNS pointing `dashboard.ojiva.ai` → your AWS IP
2. Install Nginx + Certbot on the server for HTTPS
3. Or use AWS Certificate Manager with a Load Balancer
