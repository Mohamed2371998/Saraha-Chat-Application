# 🚀 Deployment Guide

## Deploy to Render (Recommended - Free)

### 1. Create Render Account
- Go to [render.com](https://render.com)
- Sign up with GitHub

### 2. Create Web Service
1. Click "New" → "Web Service"
2. Connect your GitHub repository
3. Configure:
   - **Name**: `saraha-chat-api`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

### 3. Environment Variables
Add these in Render Dashboard:
```
NODE_ENV=production
PORT=10000
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_super_secret_key
JWT_EXPIRE=7d
FRONTEND_URL=https://your-frontend.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 4. Deploy
Click "Create Web Service" - Render will auto-deploy on every push!

---

## Deploy to Railway

1. Go to [railway.app](https://railway.app)
2. New Project → Deploy from GitHub repo
3. Add MongoDB plugin
4. Set environment variables
5. Deploy!

---

## MongoDB Atlas Setup

1. Go to [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create free cluster
3. Database Access → Create User
4. Network Access → Allow from anywhere (0.0.0.0/0)
5. Get connection string:
```
mongodb+srv://username:password@cluster.mongodb.net/saraha?retryWrites=true&w=majority
```

---

## Socket.IO Configuration for Production

### CORS Settings
Make sure your `FRONTEND_URL` matches your actual frontend domain:
```env
FRONTEND_URL=https://your-frontend.vercel.app
```

### Multiple Server Instances
If deploying multiple server instances, use Redis Adapter:
```bash
npm install @socket.io/redis-adapter redis
```

```javascript
const { createAdapter } = require('@socket.io/redis-adapter');
const { createClient } = require('redis');

const pubClient = createClient({ url: 'redis://localhost:6379' });
const subClient = pubClient.duplicate();

io.adapter(createAdapter(pubClient, subClient));
```

---

## Docker Deployment

### Dockerfile
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

### Build & Run
```bash
docker build -t saraha-chat .
docker run -p 5000:5000 --env-file .env saraha-chat
```

---

## Frontend Integration

### Socket.IO Client Setup
```javascript
import { io } from 'socket.io-client';

const socket = io('https://your-api.render.com', {
  auth: { token: localStorage.getItem('token') },
  transports: ['websocket', 'polling'], // Important for production
});
```

---

## Monitoring

### Health Check
The API includes a health check endpoint:
```
GET /api/health
```

### Recommended Tools:
- **UptimeRobot** - Free uptime monitoring
- **Sentry** - Error tracking
- **LogRocket** - Session replay

---

## Production Checklist

- [ ] Use production MongoDB (Atlas)
- [ ] Set strong JWT_SECRET
- [ ] Configure CORS for production frontend
- [ ] Enable rate limiting
- [ ] Set up monitoring
- [ ] Test Socket.IO connections
- [ ] Review error handling
- [ ] Add logging service
- [ ] Configure Redis for multi-server (if needed)

---

## Troubleshooting

### Socket.IO Connection Issues
```
1. Check CORS settings
2. Verify token is being sent in auth
3. Try with transports: ['polling', 'websocket']
```

### CORS Error
```
Add FRONTEND_URL to environment variables
```

### MongoDB Connection Failed
```
Check IP whitelist in Atlas
Verify connection string
```

---

## Support

For issues or questions:
- GitHub Issues: [your-repo]/issues
- Email: support@yourdomain.com
