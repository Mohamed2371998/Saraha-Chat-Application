# 💬 Saraha Chat Application

Anonymous messaging platform with real-time chat functionality built with Node.js, Express, MongoDB, and Socket.IO.

## ✨ Features

### Core Features
- 🔐 **User Authentication** - JWT-based auth with secure registration/login
- 💌 **Anonymous Messages** - Send and receive anonymous messages (Saraha-style)
- 💬 **Real-time Chat** - Live messaging with Socket.IO
- 👤 **User Profiles** - Customizable profiles with bios and social links
- 🔔 **Notifications** - Real-time notifications for new messages
- ✅ **Read Receipts** - Know when messages are read
- ✏️ **Message Replies** - Reply to anonymous messages
- 🎭 **Privacy Controls** - Toggle anonymous messages on/off
- ⌨️ **Typing Indicators** - See when someone is typing
- 😀 **Reactions** - React to messages with emojis

### Technical Features
- 🚀 **Socket.IO** - Real-time bidirectional communication
- 🛡️ **Security** - Helmet, CORS, Rate Limiting
- ✅ **Validation** - Input validation with express-validator
- 📝 **Logging** - Request logging with Morgan
- 🧪 **Testing** - Jest test framework setup

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (local or cloud)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/saraha-chat.git
cd saraha-chat
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment Variables**
Create a `.env` file in the root directory:
```env
NODE_ENV=development
PORT=5000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/saraha

# JWT
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

4. **Start the server**
```bash
# Development mode
npm run dev

# Production mode
npm start
```

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication Endpoints
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/auth/register` | Register new user | Public |
| POST | `/auth/login` | Login user | Public |
| GET | `/auth/check-username/:username` | Check username availability | Public |
| GET | `/auth/profile` | Get user profile | Private |
| PUT | `/auth/profile` | Update profile | Private |
| PUT | `/auth/password` | Change password | Private |

### Saraha Messages Endpoints
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/messages/profile/:username` | Get public profile | Public |
| POST | `/messages/send/:username` | Send anonymous message | Public/Private |
| GET | `/messages` | Get received messages | Private |
| GET | `/messages/:id` | Get single message | Private |
| POST | `/messages/:id/reply` | Reply to message | Private |
| DELETE | `/messages/:id` | Delete message | Private |
| PUT | `/messages/:id/read` | Mark as read | Private |
| PUT | `/messages/read-all` | Mark all as read | Private |
| POST | `/messages/:id/react` | Add reaction | Private |
| GET | `/messages/stats` | Get message statistics | Private |

### Chat Endpoints
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/chat/conversations` | Get conversations | Private |
| POST | `/chat/conversations` | Create conversation | Private |
| GET | `/chat/conversations/:id/messages` | Get messages | Private |
| POST | `/chat/conversations/:id/messages` | Send message | Private |
| PUT | `/chat/messages/:id` | Edit message | Private |
| DELETE | `/chat/messages/:id` | Delete message | Private |
| POST | `/chat/messages/:id/react` | Add reaction | Private |
| GET | `/chat/users/search` | Search users | Private |

## 🔌 Socket.IO Events

### Connection
```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'your_jwt_token' }
});
```

### Client Events (Emit)
| Event | Data | Description |
|-------|------|-------------|
| `conversation:join` | `{ conversationId }` | Join a conversation room |
| `conversation:leave` | `{ conversationId }` | Leave a conversation room |
| `message:send` | `{ conversationId, content, replyTo? }` | Send a chat message |
| `typing:start` | `{ conversationId }` | Start typing indicator |
| `typing:stop` | `{ conversationId }` | Stop typing indicator |
| `message:read` | `{ conversationId }` | Mark messages as read |
| `saraha:subscribe` | - | Subscribe to Saraha notifications |
| `users:online` | - | Get online users list |
| `user:active` | - | Update last active timestamp |

### Server Events (Listen)
| Event | Data | Description |
|-------|------|-------------|
| `message:received` | `{ message, conversationId }` | New message received |
| `notification:new_message` | `{ conversationId, message }` | New message notification |
| `typing:start` | `{ conversationId, user }` | User started typing |
| `typing:stop` | `{ conversationId, user }` | User stopped typing |
| `message:read` | `{ conversationId, userId }` | Messages marked as read |
| `saraha:new_message` | `{ message }` | New anonymous message |
| `user:online` | `{ userId, username }` | User came online |
| `user:offline` | `{ userId, username }` | User went offline |
| `users:online` | `[users]` | List of online users |
| `error` | `{ message }` | Error message |

## 📝 Example Usage

### Send Anonymous Message
```javascript
// Public (anonymous)
fetch('/api/messages/send/johndoe', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    content: 'You are amazing! Keep up the great work!'
  })
});

// Authenticated (not anonymous)
fetch('/api/messages/send/johndoe', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer <token>'
  },
  body: JSON.stringify({
    content: 'Hey! Just wanted to say hi!'
  })
});
```

### Real-time Chat with Socket.IO
```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: { token: 'your_jwt_token' }
});

// Join conversation
socket.emit('conversation:join', 'conversation_id');

// Send message
socket.emit('message:send', {
  conversationId: 'conversation_id',
  content: 'Hello!',
  replyTo: null // optional
});

// Listen for new messages
socket.on('message:received', (data) => {
  console.log('New message:', data.message);
});

// Typing indicator
socket.emit('typing:start', 'conversation_id');
setTimeout(() => {
  socket.emit('typing:stop', 'conversation_id');
}, 3000);
```

## 📁 Project Structure

```
saraha-chat/
├── src/
│   ├── config/
│   │   └── database.js       # Database configuration
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── chatController.js
│   │   └── messageController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validators.js
│   ├── models/
│   │   ├── ChatMessage.js
│   │   ├── Conversation.js
│   │   ├── Message.js
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── chat.js
│   │   └── messages.js
│   ├── socket/
│   │   └── socketHandler.js  # Socket.IO event handlers
│   ├── utils/
│   │   └── jwt.js
│   └── server.js             # Main entry point
├── tests/
├── package.json
├── README.md
└── .env
```

## 🛡️ Security Features

- **Helmet** - Secure HTTP headers
- **CORS** - Cross-origin resource sharing
- **Rate Limiting** - Prevent abuse
- **Input Validation** - Sanitize user inputs
- **Password Hashing** - bcryptjs
- **JWT Tokens** - Secure authentication

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test -- --coverage
```

## 🚀 Deployment

### Deploy to Render
1. Create a new Web Service on [Render](https://render.com)
2. Connect your GitHub repository
3. Add environment variables
4. Deploy!

### Environment Variables for Production
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_strong_secret_key
JWT_EXPIRE=7d
FRONTEND_URL=https://your-frontend.com
```

## 🔗 Frontend Integration

This backend is designed to work with any frontend framework. Here's a simple React example:

```jsx
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

function Chat() {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const newSocket = io('http://localhost:5000', {
      auth: { token: localStorage.getItem('token') }
    });
    
    newSocket.on('message:received', (data) => {
      setMessages(prev => [...prev, data.message]);
    });

    setSocket(newSocket);
    return () => newSocket.close();
  }, []);

  const sendMessage = (content) => {
    socket.emit('message:send', {
      conversationId: 'conv_id',
      content
    });
  };

  return (
    // Your chat UI
  );
}
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Author

Your Name - [your.email@example.com](mailto:your.email@example.com)

---

⭐ Star this repo if you find it helpful!
