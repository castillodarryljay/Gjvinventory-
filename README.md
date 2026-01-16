# Market Inventory Mate - Source Code

## 🚨 DEPLOYMENT INSTRUCTIONS 🚨

**You cannot drag-and-drop this Source Code folder to Netlify directly.** 
Netlify Drop does not support building Source Code. It only supports "Static Sites" (HTML/CSS/JS).

### Method 1: GitHub (Recommended)
1. Create a new repository on GitHub.
2. Upload all files from this folder to the repository.
3. Go to Netlify -> "Add new site" -> "Import an existing project".
4. Select GitHub and choose your repository.
5. Netlify will automatically detect `npm run build` and deploy it successfully.

### Method 2: Manual Build
1. Install Node.js on your computer.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Run `npm run build`.
5. A **`dist`** folder will be created.
6. Drag and drop ONLY the **`dist`** folder to Netlify Drop.

### Structure
- `src/`: Contains all the application logic (React/TypeScript).
- `public/`: Static assets.
- `index.html` points to `/src/index.tsx`.
