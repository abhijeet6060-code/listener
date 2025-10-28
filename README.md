# 🎵 Listener - Music Streaming Platform

A production-ready music streaming web application with role-based authentication, song approval workflow, and real-time music playback.

## 🌟 Features

### User Features
- **Browse Music Library**: Explore approved songs with search functionality
- **Create Playlists**: Organize your favorite tracks into custom playlists
- **Music Player**: Built-in player with play/pause, volume control, and queue management
- **User Authentication**: Secure JWT-based authentication

### Artist Features
- **Upload Songs**: Upload audio files with cover images and metadata
- **Track Performance**: View play counts and song statistics
- **Approval Status**: Monitor upload status (pending, approved, rejected)
- **Artist Dashboard**: Dedicated dashboard for managing your music

### Admin Features
- **Song Moderation**: Review and approve/reject pending songs
- **Platform Statistics**: View total users, songs, and engagement metrics
- **Content Management**: Full control over platform content
- **Easy Access**: Predefined admin credentials (theroyalsvalley@gmail.com / admin123)

## 🎨 Design

- **Light Theme**: Modern, vibrant design with coral and amber accent colors
- **Responsive**: Works seamlessly on desktop and mobile devices
- **Glassmorphism**: Beautiful frosted glass effects throughout
- **Smooth Animations**: Polished micro-interactions and transitions

## 🚀 Quick Start

### Admin Access
- **Email**: theroyalsvalley@gmail.com
- **Password**: admin123

### AWS S3 Configuration
Add your AWS credentials to `/app/backend/.env`:
```env
AWS_ACCESS_KEY_ID="your-aws-access-key"
AWS_SECRET_ACCESS_KEY="your-aws-secret-key"
AWS_REGION="us-east-1"
AWS_S3_BUCKET="your-bucket-name"
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

### Songs
- `GET /api/songs` - Get all approved songs
- `POST /api/songs/upload` - Upload song (artists only)
- `POST /api/songs/{id}/play` - Record play

### Admin
- `GET /api/admin/pending-songs` - Get pending songs
- `POST /api/admin/songs/{id}/approve` - Approve/reject song
- `GET /api/admin/stats` - Get platform statistics

## 🎯 User Roles

- **User**: Browse songs, create playlists, play music
- **Artist**: All user features + upload songs, view stats
- **Admin**: All features + approve/reject songs, view platform stats

---

Built with FastAPI, React, and MongoDB
