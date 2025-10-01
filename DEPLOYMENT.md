# Deployment Guide

## 🚀 Quick Deploy Options

### Option 1: Railway (Recommended)

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/yourusername/task-manager.git
   git push -u origin main
   ```

2. **Deploy on Railway**:
   - Go to [railway.app](https://railway.app)
   - Click "Deploy from GitHub repo"
   - Select your repository
   - Railway will auto-detect and deploy!

3. **Add PostgreSQL Database**:
   - In Railway dashboard, click "New" → "Database" → "PostgreSQL"
   - Railway will automatically set `DATABASE_URL` environment variable

### Option 2: Render

1. **Push to GitHub** (same as above)

2. **Deploy on Render**:
   - Go to [render.com](https://render.com)
   - Click "New" → "Web Service"
   - Connect your GitHub repository
   - Render will use the `render.yaml` configuration

3. **Add PostgreSQL Database**:
   - Create a new PostgreSQL database on Render
   - Copy the connection string to `DATABASE_URL` environment variable

### Option 3: Heroku

1. **Install Heroku CLI**:
   ```bash
   brew install heroku/brew/heroku  # macOS
   ```

2. **Deploy**:
   ```bash
   heroku create your-task-manager-app
   heroku addons:create heroku-postgresql:mini
   git push heroku main
   ```

## 🔧 Environment Variables

Set these in your deployment platform:

- `NODE_ENV=production`
- `DATABASE_URL=postgresql://username:password@host:port/database`

## 🧪 Local Testing with PostgreSQL

1. **Install PostgreSQL locally**:
   ```bash
   brew install postgresql  # macOS
   brew services start postgresql
   ```

2. **Create database**:
   ```bash
   createdb taskmanager
   ```

3. **Set environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env and set:
   NODE_ENV=production
   DATABASE_URL=postgresql://localhost:5432/taskmanager
   ```

4. **Install dependencies and run**:
   ```bash
   npm install
   npm start
   ```

## 📊 Database Features

- **Development**: Uses SQLite (no setup required)
- **Production**: Uses PostgreSQL (scalable, multi-user)
- **Auto-migration**: Database schema created automatically
- **Fallback**: Gracefully falls back to SQLite if PostgreSQL unavailable

## 🔒 Production Considerations

- Database connection pooling ✅
- Environment-based configuration ✅
- Error handling ✅
- CORS enabled ✅
- Static file serving ✅

## 🎯 Next Steps

After deployment, consider adding:
- User authentication
- Rate limiting
- Input validation
- Logging system
- Monitoring (Sentry)
- CDN for static assets