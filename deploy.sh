#!/bin/bash

echo "🚀 SkyZio Deployment Script"
echo "=========================="

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "❌ Git repository not found. Please initialize git first:"
    echo "   git init"
    echo "   git add ."
    echo "   git commit -m 'Initial commit'"
    echo "   git remote add origin https://github.com/yourusername/skyzio.git"
    echo "   git push -u origin main"
    exit 1
fi

# Check if backend is ready
echo "📋 Checking backend..."
if [ ! -f "apps/backend/package.json" ]; then
    echo "❌ Backend package.json not found"
    exit 1
fi

# Check if frontend is ready
echo "📋 Checking frontend..."
if [ ! -f "apps/frontend/package.json" ]; then
    echo "❌ Frontend package.json not found"
    exit 1
fi

echo "✅ All files are ready for deployment!"

echo ""
echo "🌐 Deployment Instructions:"
echo "=========================="
echo ""
echo "1. BACKEND DEPLOYMENT (Render):"
echo "   - Go to https://render.com"
echo "   - Sign up/login with GitHub"
echo "   - Click 'New +' → 'Web Service'"
echo "   - Connect your GitHub repository"
echo "   - Configure:"
echo "     • Name: skyzio-backend"
echo "     • Root Directory: apps/backend"
echo "     • Build Command: npm ci && npm run build"
echo "     • Start Command: npm start"
echo "   - Add environment variables (see DEPLOYMENT.md)"
echo "   - Click 'Create Web Service'"
echo ""
echo "2. FRONTEND DEPLOYMENT (Netlify):"
echo "   - Go to https://netlify.com"
echo "   - Sign up/login with GitHub"
echo "   - Click 'New site from Git'"
echo "   - Connect your GitHub repository"
echo "   - Configure:"
echo "     • Base directory: apps/frontend"
echo "     • Build command: npm run build"
echo "     • Publish directory: dist"
echo "   - Add environment variables (see DEPLOYMENT.md)"
echo "   - Click 'Deploy site'"
echo ""
echo "3. UPDATE FRONTEND API URL:"
echo "   - After backend deploys, get the URL (e.g., https://skyzio-backend.onrender.com)"
echo "   - Update frontend environment variable VITE_API_URL"
echo "   - Redeploy frontend"
echo ""
echo "📖 For detailed instructions, see: apps/backend/DEPLOYMENT.md"
echo ""
echo "🎉 Your SkyZio app will be live worldwide!"
