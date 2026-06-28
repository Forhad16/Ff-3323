# STC VPN — Server Setup Guide

Two servers to set up:
- **Server 1 (STC-SAWA-Trojan)** → Oracle Cloud Free Tier ARM VM, Bahrain
- **Server 2 (STC-FreeNet-VRay-2)** → Cloudflare Tunnel + Xray WebSocket (no VPS)

---

## SERVER 1: Oracle Cloud Free Tier (Bahrain) — Trojan Protocol

### Step 1: Create Oracle Cloud Account
1. Go to https://cloud.oracle.com/free
2. Sign up — credit card required but NOT charged (always free tier)
3. Select **Home Region: Middle East (Bahrain)** — `me-jeddah-1`
   - ⚠️ You CANNOT change region after signup — pick Bahrain now

### Step 2: Create VM Instance
1. Go to **Compute → Instances → Create Instance**
2. Settings:
   - **Name**: `stc-sawa-trojan`
   - **Image**: Ubuntu 22.04
   - **Shape**: `VM.Standard.A1.Flex` (ARM, Always Free)
     - OCPUs: 4, RAM: 24 GB (max free)
   - **Networking**: Create new VCN, assign public IP
3. Download your SSH private key when prompted
4. Click **Create**

### Step 3: Open Firewall Ports
In Oracle Cloud Console:
1. Go to **Networking → Virtual Cloud Networks → your VCN → Security Lists**
2. Add Ingress Rules:
   - Port **443** (TCP) — Trojan
   - Port **80** (TCP) — cert renewal
   - Port **22** (TCP) — SSH (already open)

### Step 4: SSH Into Your VM
```bash
ssh -i ~/your-key.key ubuntu@YOUR_VM_PUBLIC_IP
```

### Step 5: Install Xray with Trojan
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Xray
bash <(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)

# Generate UUID for user
cat /proc/sys/kernel/random/uuid
# Copy this UUID — you'll need it
```

### Step 6: Get TLS Certificate (free via Let's Encrypt)
You need a domain for TLS. Options:
- Use a free subdomain: https://freedns.afraid.org
- Or use any domain you have

```bash
sudo apt install certbot -y
sudo certbot certonly --standalone -d your.domain.com
# Certs will be at: /etc/letsencrypt/live/your.domain.com/
```

### Step 7: Configure Xray for Trojan
```bash
sudo nano /usr/local/etc/xray/config.json
```

Paste this config (replace placeholders):
```json
{
  "log": { "loglevel": "warning" },
  "inbounds": [{
    "port": 443,
    "protocol": "trojan",
    "settings": {
      "clients": [{ "password": "YOUR_STRONG_PASSWORD_HERE" }],
      "fallbacks": [{ "dest": 80 }]
    },
    "streamSettings": {
      "network": "tcp",
      "security": "tls",
      "tlsSettings": {
        "certificates": [{
          "certificateFile": "/etc/letsencrypt/live/your.domain.com/fullchain.pem",
          "keyFile": "/etc/letsencrypt/live/your.domain.com/privkey.pem"
        }]
      }
    }
  }],
  "outbounds": [
    { "protocol": "freedom", "tag": "direct" },
    { "protocol": "blackhole", "tag": "block" }
  ]
}
```

```bash
sudo systemctl restart xray
sudo systemctl enable xray
sudo systemctl status xray
```

### Step 8: Update Your App's Server Config

Once your server is running, call this API endpoint (as admin):

```bash
curl -X POST https://your-app.com/api/configs/11 \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "configType": "trojan",
    "host": "your.domain.com",
    "port": 443,
    "password": "YOUR_STRONG_PASSWORD_HERE",
    "network": "tcp",
    "tls": true,
    "sni": "your.domain.com"
  }'
```

Also update the server IP in DB (server id=11):
```bash
curl -X PUT https://your-app.com/api/servers/11 \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "ip": "YOUR_VM_PUBLIC_IP" }'
```

---

## SERVER 2: Cloudflare Tunnel + Xray WebSocket (Free)

This requires NO VPS — runs Xray on any cheap/free server, tunneled via Cloudflare.

### What you need:
- A free domain (get one at https://www.freenom.com OR https://nic.eu.org — takes 1-3 days to approve)
- OR buy a cheap domain (~$1/yr at Namecheap)
- Cloudflare free account: https://cloudflare.com

### Step 1: Add domain to Cloudflare
1. Sign up at cloudflare.com
2. Add your domain → follow DNS setup steps
3. Your domain is now on Cloudflare

### Step 2: Get a small server to run Xray
Options:
- **Oracle Cloud** — add a second free VM (you get 2 free ARM VMs total)
- **Fly.io free tier** — free 3 VMs
- **Render.com** — free tier

For Oracle Cloud 2nd VM (repeat Step 2-4 from Server 1, pick any region):

### Step 3: Install Xray + cloudflared on your server
```bash
# Install Xray
bash <(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)

# Generate UUID
cat /proc/sys/kernel/random/uuid
# Save this UUID

# Install cloudflared
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared-linux-amd64.deb
```

### Step 4: Configure Xray for VLESS over WebSocket
```bash
sudo nano /usr/local/etc/xray/config.json
```

```json
{
  "log": { "loglevel": "warning" },
  "inbounds": [{
    "port": 10000,
    "listen": "127.0.0.1",
    "protocol": "vless",
    "settings": {
      "clients": [{ "id": "YOUR_UUID_HERE", "level": 0 }],
      "decryption": "none"
    },
    "streamSettings": {
      "network": "ws",
      "security": "none",
      "wsSettings": { "path": "/stcvpn" }
    }
  }],
  "outbounds": [
    { "protocol": "freedom", "tag": "direct" }
  ]
}
```

```bash
sudo systemctl restart xray
sudo systemctl enable xray
```

### Step 5: Create Cloudflare Tunnel
```bash
cloudflared tunnel login
cloudflared tunnel create stcfreenet
cloudflared tunnel route dns stcfreenet vpn.your-domain.com
```

Create tunnel config:
```bash
mkdir -p ~/.cloudflared
nano ~/.cloudflared/config.yml
```

```yaml
tunnel: stcfreenet
credentials-file: /root/.cloudflared/YOUR_TUNNEL_ID.json

ingress:
  - hostname: vpn.your-domain.com
    service: http://localhost:10000
  - service: http_status:404
```

```bash
# Start tunnel as service
cloudflared service install
sudo systemctl start cloudflared
sudo systemctl enable cloudflared
```

### Step 6: Update Your App's Server Config

```bash
curl -X POST https://your-app.com/api/configs/12 \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "configType": "vless",
    "host": "vpn.your-domain.com",
    "port": 443,
    "uuid": "YOUR_UUID_HERE",
    "network": "ws",
    "tls": true,
    "sni": "vpn.your-domain.com",
    "wsPath": "/stcvpn",
    "wsHost": "vpn.your-domain.com"
  }'
```

Update server IP in DB (server id=12):
```bash
curl -X PUT https://your-app.com/api/servers/12 \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "ip": "YOUR_SERVER_IP_OR_TUNNEL_DOMAIN" }'
```

---

## Final Step: Enable Real VPN Tunnel in Mobile App

The app currently runs in **UI-only mode** (no actual traffic routed).
To enable the real Android VPN tunnel:

```bash
# In packages/mobile:
npx expo prebuild        # eject to bare workflow
bun add react-native-v2ray
npx react-native run-android
```

Add to `android/app/src/main/AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.BIND_VPN_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
```

The `lib/vpn.ts` module is already wired — it auto-detects `react-native-v2ray`
and switches from UI-only mode to real tunnel automatically.

---

## Summary

| Server | Protocol | Status | Needs |
|--------|----------|--------|-------|
| STC-SAWA-Trojan | Trojan/TLS | Waiting for Oracle VM | Oracle account + domain |
| STC-FreeNet-VRay-2 | VLESS/WS/CF | Waiting for Cloudflare tunnel | Domain + Cloudflare account |
| Mobile VPN tunnel | Xray Android | UI-only mode | expo prebuild + react-native-v2ray |
