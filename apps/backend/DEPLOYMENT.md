# 🚀 SkyZio Deployment Guide

## 📋 **Deployment Checklist**

### **Backend Deployment (Render)**

1. **Go to [render.com](https://render.com)** and sign up/login
2. **Click "New +" → "Web Service"**
3. **Connect your GitHub repository**
4. **Configure the service:**
   - **Name**: `skyzio-backend`
   - **Root Directory**: `apps/backend`
   - **Environment**: `Node`
   - **Build Command**: `npm ci && npm run build`
   - **Start Command**: `npm start`

5. **Add Environment Variables:**
   ```
   PORT=8080
   CORS_ORIGIN=https://your-frontend-domain.netlify.app
   SUPABASE_URL=https://ucysjjrylrefayxraltz.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjeXNqanJ5bHJlZmF5eHJhbHR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1NDgxOTA5OSwiZXhwIjoyMDcwMzk1MDk5fQ.SMseN12gc7RLzyBh4-CQl0U-Rvv6hnY4S0xrIbcSD00
   SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjeXNqanJ5bHJlZmF5eHJhbHR6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ4MTkwOTksImV4cCI6MjA3MDM5NTA5OX0.yx-ccXQA-D4Z8Hu8lQaNow5i5aeTMVgbg-sobpOKB3s
   DEFAULT_EXCLUDED_AIRLINES=PC,FR,W6,U2
   ```

6. **Click "Create Web Service"**

### **Frontend Deployment (Netlify)**

1. **Go to [netlify.com](https://netlify.com)** and sign up/login
2. **Click "New site from Git"**
3. **Connect your GitHub repository**
4. **Configure the build:**
   - **Base directory**: `apps/frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`

5. **Add Environment Variables:**
   ```
   VITE_API_URL=https://your-backend-domain.onrender.com
   VITE_SUPABASE_URL=https://ucysjjrylrefayxraltz.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjeXNqanJ5bHJlZmF5eHJhbHR6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ4MTkwOTksImV4cCI6MjA3MDM5NTA5OX0.yx-ccXQA-D4Z8Hu8lQaNow5i5aeTMVgbg-sobpOKB3s
   ```

6. **Click "Deploy site"**

## 🔧 **Alternative: Vercel Deployment**

### **Frontend on Vercel:**
1. **Go to [vercel.com](https://vercel.com)**
2. **Import your GitHub repository**
3. **Set root directory to `apps/frontend`**
4. **Add environment variables**
5. **Deploy**

### **Backend on Railway:**
1. **Go to [railway.app](https://railway.app)**
2. **Connect GitHub repository**
3. **Set root directory to `apps/backend`**
4. **Add environment variables**
5. **Deploy**

## 🌐 **Custom Domain Setup**

### **Backend Domain:**
- Render provides: `https://skyzio-backend.onrender.com`
- You can add custom domain in Render dashboard

### **Frontend Domain:**
- Netlify provides: `https://random-name.netlify.app`
- You can add custom domain in Netlify dashboard

## 🔒 **Security Checklist**

✅ **Environment Variables**: All sensitive data in env vars  
✅ **CORS Configuration**: Frontend domain whitelisted  
✅ **Database Security**: Supabase RLS enabled  
✅ **API Keys**: Stored securely in environment  
✅ **HTTPS**: Automatic SSL certificates  

## 📊 **Monitoring**

### **Backend Health Check:**
```
https://your-backend-domain.onrender.com/health
```

### **Frontend Status:**
- Netlify/Vercel dashboard shows deployment status
- Automatic deployments on git push

## 🚀 **Post-Deployment**

1. **Test the live app**
2. **Verify all features work**
3. **Check mobile responsiveness**
4. **Test flight search functionality**
5. **Verify user authentication**

## 📞 **Support**

If you encounter issues:
1. Check deployment logs
2. Verify environment variables
3. Test API endpoints
4. Check CORS configuration

---

**Your SkyZio app will be live and accessible worldwide!** 🌍✈️
