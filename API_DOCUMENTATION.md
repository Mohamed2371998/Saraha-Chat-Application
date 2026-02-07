# Saraha Chat API Documentation

## Base URL
```
Development: http://localhost:5000/api
Production: https://your-domain.com/api
```

## Authentication

All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

---

## 🔐 Authentication Endpoints

### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "123456",
  "displayName": "John Doe"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "username": "johndoe",
    "email": "john@example.com",
    "displayName": "John Doe",
    "profileUrl": "/u/johndoe",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Login User
```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "123456"
}
```

### Check Username Availability
```http
GET /auth/check-username/johndoe
```

**Response:**
```json
{
  "success": true,
  "data": {
    "available": true
  }
}
```

---

## 💌 Saraha Messages Endpoints

### Get Public Profile
```http
GET /messages/profile/johndoe
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "username": "johndoe",
    "displayName": "John Doe",
    "avatar": "",
    "bio": "Hello! Send me anonymous messages!",
    "allowAnonymous": true,
    "allowMessages": true,
    "socialLinks": {
      "twitter": "",
      "instagram": "",
      "facebook": "",
      "website": ""
    },
    "messageCount": {
      "received": 50,
      "sent": 10
    }
  }
}
```

### Send Anonymous Message
```http
POST /messages/send/johndoe
```

**Request Body:**
```json
{
  "content": "You are amazing! Keep up the great work!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Message sent successfully",
  "data": {
    "_id": "...",
    "content": "You are amazing! Keep up the great work!",
    "isAnonymous": true,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### Get Received Messages
```http
GET /messages?page=1&limit=20&filter=all
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)
- `filter` - Filter by: `all`, `unread`, `read`

**Response:**
```json
{
  "success": true,
  "count": 20,
  "unreadCount": 5,
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "pages": 3
  },
  "data": [
    {
      "_id": "...",
      "content": "Great job today!",
      "isAnonymous": true,
      "isRead": false,
      "isReplied": false,
      "reactions": [
        { "emoji": "❤️", "count": 3, "users": ["..."] }
      ],
      "timeAgo": "5m ago",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### Reply to Message
```http
POST /messages/:id/reply
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "content": "Thank you so much! ❤️"
}
```

### Mark Message as Read
```http
PUT /messages/:id/read
Authorization: Bearer <token>
```

### Mark All as Read
```http
PUT /messages/read-all
Authorization: Bearer <token>
```

### Delete Message (Soft Delete)
```http
DELETE /messages/:id
Authorization: Bearer <token>
```

### Add Reaction
```http
POST /messages/:id/react
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "emoji": "❤️"
}
```

### Get Message Statistics
```http
GET /messages/stats
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "received": 150,
    "unread": 5,
    "sent": 30,
    "receivedToday": 3
  }
}
```

---

## 💬 Chat Endpoints

### Get Conversations
```http
GET /chat/conversations
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "_id": "...",
      "isGroup": false,
      "participant": {
        "_id": "...",
        "username": "janedoe",
        "displayName": "Jane Doe",
        "avatar": "",
        "isActive": true,
        "lastActive": "2024-01-15T10:30:00.000Z"
      },
      "lastMessage": {
        "_id": "...",
        "content": "Hey! How are you?",
        "createdAt": "2024-01-15T10:30:00.000Z"
      },
      "unreadCount": 2,
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### Create Conversation
```http
POST /chat/conversations
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "userId": "..."
}
```

### Get Messages
```http
GET /chat/conversations/:id/messages?page=1&limit=50
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "count": 50,
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 120,
    "pages": 3
  },
  "data": [
    {
      "_id": "...",
      "sender": {
        "_id": "...",
        "username": "janedoe",
        "displayName": "Jane Doe",
        "avatar": ""
      },
      "content": "Hey! How are you?",
      "type": "text",
      "isRead": true,
      "readBy": [
        { "user": "...", "readAt": "2024-01-15T10:30:00.000Z" }
      ],
      "isEdited": false,
      "reactions": [
        { "emoji": "👍", "users": ["..."] }
      ],
      "timeAgo": "5m ago",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### Send Message
```http
POST /chat/conversations/:id/messages
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "content": "I'm doing great! Thanks for asking!",
  "replyTo": "..." // optional
}
```

### Edit Message
```http
PUT /chat/messages/:id
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "content": "Edited message content"
}
```

### Delete Message
```http
DELETE /chat/messages/:id
Authorization: Bearer <token>
```

### Add Reaction
```http
POST /chat/messages/:id/react
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "emoji": "❤️"
}
```

### Search Users
```http
GET /chat/users/search?q=john
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "_id": "...",
      "username": "johndoe",
      "displayName": "John Doe",
      "avatar": ""
    }
  ]
}
```

---

## 🔌 Socket.IO Events

### Connection
```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'your_jwt_token' }
});
```

### Client → Server Events

#### Join Conversation
```javascript
socket.emit('conversation:join', 'conversation_id');
```

#### Send Message
```javascript
socket.emit('message:send', {
  conversationId: 'conversation_id',
  content: 'Hello!',
  replyTo: null // optional - message ID to reply to
});
```

#### Typing Indicators
```javascript
socket.emit('typing:start', 'conversation_id');
socket.emit('typing:stop', 'conversation_id');
```

#### Mark Messages as Read
```javascript
socket.emit('message:read', { conversationId: 'conversation_id' });
```

#### Subscribe to Saraha Notifications
```javascript
socket.emit('saraha:subscribe');
```

### Server → Client Events

#### New Message Received
```javascript
socket.on('message:received', (data) => {
  console.log(data.conversationId);
  console.log(data.message);
});
```

#### New Message Notification
```javascript
socket.on('notification:new_message', (data) => {
  console.log(data.conversationId);
  console.log(data.message);
});
```

#### Typing Indicator
```javascript
socket.on('typing:start', (data) => {
  console.log(`${data.user.username} is typing...`);
});

socket.on('typing:stop', (data) => {
  console.log(`${data.user.username} stopped typing`);
});
```

#### New Saraha Message
```javascript
socket.on('saraha:new_message', (data) => {
  console.log('New anonymous message:', data.message);
});
```

#### User Online/Offline
```javascript
socket.on('user:online', (data) => {
  console.log(`${data.username} is now online`);
});

socket.on('user:offline', (data) => {
  console.log(`${data.username} went offline`);
});
```

---

## ❌ Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [...]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Not authorized, no token"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "This user is not accepting messages"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "User not found"
}
```

---

## 📱 Example Frontend Integration

### React Hook for Socket.IO
```javascript
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export const useSocket = (token) => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!token) return;

    socketRef.current = io('http://localhost:5000', {
      auth: { token }
    });

    socketRef.current.on('connect', () => {
      setIsConnected(true);
    });

    socketRef.current.on('disconnect', () => {
      setIsConnected(false);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [token]);

  return { socket: socketRef.current, isConnected };
};
```

### Send Anonymous Message
```javascript
const sendAnonymousMessage = async (username, content) => {
  const response = await fetch(`/api/messages/send/${username}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content })
  });
  return response.json();
};
```
