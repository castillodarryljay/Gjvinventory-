
import React, { useState, useEffect } from 'react';
import { Beef, Utensils, Code, Loader2, MonitorSmartphone } from 'lucide-react';
import JSZip from 'jszip';

interface HomeProps {
  onSelectShop: (shopId: 'meat' | 'burger', posMode?: boolean) => void;
}

export const Home: React.FC<HomeProps> = ({ onSelectShop }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isNetlify, setIsNetlify] = useState(false);

  useEffect(() => {
    // Check if running on Netlify
    if (window.location.hostname.includes('netlify.app')) {
      setIsNetlify(true);
    }
  }, []);

  const handleDownloadSource = async () => {
    setIsDownloading(true);
    try {
      const zip = new JSZip();

      // 1. Define Standard Config Files
      const packageJson = {
        name: "market-inventory-mate",
        private: true,
        version: "2.8.0",
        type: "module",
        scripts: {
          "dev": "vite",
          "build": "vite build",
          "preview": "vite preview"
        },
        dependencies: {
          "react": "^18.3.1",
          "react-dom": "^18.3.1",
          "lucide-react": "^0.363.0",
          "uuid": "^9.0.1",
          "date-fns": "^3.6.0",
          "html2canvas": "^1.4.1",
          "jszip": "^3.10.1",
          "xlsx": "0.18.5",
          "peerjs": "^1.5.2",
          "firebase": "^10.12.0",
          "@google/genai": "^0.1.1" 
        },
        devDependencies: {
          "@types/react": "^18.2.66",
          "@types/react-dom": "^18.2.22",
          "@types/uuid": "^9.0.8",
          "@vitejs/plugin-react": "^4.2.1",
          "typescript": "^5.2.2",
          "vite": "^5.2.0",
          "autoprefixer": "^10.4.19",
          "postcss": "^8.4.38",
          "tailwindcss": "^3.4.3"
        }
      };

      const tsConfig = {
        "compilerOptions": {
          "target": "ES2020",
          "useDefineForClassFields": true,
          "lib": ["ES2020", "DOM", "DOM.Iterable"],
          "module": "ESNext",
          "skipLibCheck": true,
          "moduleResolution": "bundler",
          "allowImportingTsExtensions": true,
          "resolveJsonModule": true,
          "isolatedModules": true,
          "noEmit": true,
          "jsx": "react-jsx",
          "strict": false,
          "noUnusedLocals": false,
          "noUnusedParameters": false,
          "noFallthroughCasesInSwitch": true
        },
        "include": ["src"],
        "references": [{ "path": "./tsconfig.node.json" }]
      };

      const tsConfigNode = {
        "compilerOptions": {
          "composite": true,
          "skipLibCheck": true,
          "module": "ESNext",
          "moduleResolution": "bundler",
          "allowSyntheticDefaultImports": true
        },
        "include": ["vite.config.ts"]
      };

      // Get API Key safely
      const currentApiKey = (window as any).process?.env?.API_KEY || "AIzaSyAetbL6veiTvnG8FSxjZrmXeuKcU-_NbCg";
      
      const viteConfig = `
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.API_KEY': JSON.stringify("${currentApiKey}")
  },
  build: {
    outDir: 'dist'
  }
})
      `;

      // 2. Add Config files to Root
      zip.file('package.json', JSON.stringify(packageJson, null, 2));
      zip.file('tsconfig.json', JSON.stringify(tsConfig, null, 2));
      zip.file('tsconfig.node.json', JSON.stringify(tsConfigNode, null, 2));
      zip.file('vite.config.ts', viteConfig);
      
      // Netlify specific config
      zip.file('netlify.toml', `[build]\n  command = "npm run build"\n  publish = "dist"`);
      
      // README instructions
      zip.file('README.md', `# Market Inventory Mate - Source Code

## 🚨 DEPLOYMENT INSTRUCTIONS 🚨

**You cannot drag-and-drop this Source Code folder to Netlify directly.** 
Netlify Drop does not support building Source Code. It only supports "Static Sites" (HTML/CSS/JS).

### Method 1: GitHub (Recommended)
1. Create a new repository on GitHub.
2. Upload all files from this folder to the repository.
3. Go to Netlify -> "Add new site" -> "Import an existing project".
4. Select GitHub and choose your repository.
5. Netlify will automatically detect \`npm run build\` and deploy it successfully.

### Method 2: Manual Build
1. Install Node.js on your computer.
2. Open a terminal in this folder.
3. Run \`npm install\`.
4. Run \`npm run build\`.
5. A **\`dist\`** folder will be created.
6. Drag and drop ONLY the **\`dist\`** folder to Netlify Drop.

### Structure
- \`src/\`: Contains all the application logic (React/TypeScript).
- \`public/\`: Static assets.
- \`index.html\` points to \`/src/index.tsx\`.
`);

      // 3. Process Source Files - MOVED INTO SRC/ FOLDER
      const srcFiles = [
        'index.tsx', 'App.tsx', 'types.ts', 'constants.ts',
        'services/storageService.ts', 'services/firebaseService.ts', 'services/p2pService.ts', 'services/aiService.ts',
        'components/DateSelector.tsx', 'components/CategorySummary.tsx', 'components/InventoryForm.tsx',
        'components/InventoryList.tsx', 'components/ReportModal.tsx', 'components/NoteModal.tsx',
        'components/SettingsModal.tsx', 'components/ManageItemsModal.tsx', 'components/AiAssistantModal.tsx',
        'components/Home.tsx', 'components/SupplyInventoryTable.tsx', 'components/SalesEntryTable.tsx', 'components/POSView.tsx'
      ];

      const publicFiles = ['manifest.json', 'metadata.json', 'sw.js', '_redirects'];

      // Add files to 'src/' folder in zip
      await Promise.all(srcFiles.map(async (filePath) => {
        try {
          const response = await fetch(`/${filePath}`);
          if (response.ok) {
            const text = await response.text();
            zip.file(`src/${filePath}`, text);
          }
        } catch (err) { console.warn(err); }
      }));

      // Add files to 'public/' folder in zip
      await Promise.all(publicFiles.map(async (filePath) => {
        try {
          const response = await fetch(`/${filePath}`);
          if (response.ok) {
            const text = await response.text();
            zip.file(`public/${filePath}`, text);
          }
        } catch (err) { console.warn(err); }
      }));

      // Special handling for _redirects (ensure it is in public)
      zip.file('public/_redirects', '/*  /index.html  200');

      // 4. Handle index.html (Root)
      try {
        const response = await fetch('/index.html');
        if (response.ok) {
          let html = await response.text();
          
          // Remove importmap (not needed for build)
          html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '');
          
          // FIX: Point to /src/index.tsx for Standard Vite Structure
          if (html.includes('src="/index.tsx"')) {
             html = html.replace('src="/index.tsx"', 'src="/src/index.tsx"');
          } else if (!html.includes('src="/src/index.tsx"')) {
             html = html.replace('</body>', '  <script type="module" src="/src/index.tsx"></script>\n  </body>');
          }
          
          zip.file('index.html', html);
        }
      } catch (err) { console.warn(err); }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'inventory-mate-source.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

    } catch (error) {
      console.error("Failed to download source", error);
      alert("Failed to generate source code zip.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col items-center justify-center p-6 text-white relative">
      
      {!isNetlify && (
        <div className="absolute top-6 right-6">
           <button
            onClick={handleDownloadSource}
            disabled={isDownloading}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white px-4 py-2 rounded-full border border-slate-700 transition-all text-sm font-bold disabled:opacity-50"
          >
            {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Code className="w-4 h-4" />}
            {isDownloading ? 'Zipping...' : 'Download Code'}
          </button>
        </div>
      )}

      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-2 text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
          Inventory Mate
        </h1>
        <p className="text-slate-400 text-lg">Select your business to continue</p>
      </div>

      <div className="flex flex-col md:flex-row justify-center items-stretch w-full max-w-4xl gap-6">
        {/* Burger Shop Option */}
        <button
          onClick={() => onSelectShop('burger')}
          className="group relative overflow-hidden bg-amber-900/40 hover:bg-amber-900/60 border-2 border-amber-500/30 hover:border-amber-500 rounded-3xl p-8 flex flex-col items-center justify-center gap-6 transition-all duration-300 hover:scale-105 shadow-xl flex-1"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-amber-900/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <div className="bg-amber-500 p-6 rounded-full shadow-lg shadow-amber-900/50 relative z-10 group-hover:-rotate-6 transition-transform">
            <Utensils className="w-16 h-16 text-white" />
          </div>
          
          <div className="text-center relative z-10">
            <h2 className="text-3xl font-bold text-white mb-2">Burger Shop</h2>
            <p className="text-amber-200/70 text-sm">Inventory & Sales Logs</p>
          </div>
        </button>

        {/* POS System Option */}
        <button
          onClick={() => onSelectShop('burger', true)}
          className="group relative overflow-hidden bg-indigo-900/40 hover:bg-indigo-900/60 border-2 border-indigo-500/30 hover:border-indigo-400 rounded-3xl p-8 flex flex-col items-center justify-center gap-6 transition-all duration-300 hover:scale-105 shadow-xl flex-1"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-indigo-900/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <div className="bg-indigo-500 p-6 rounded-full shadow-lg shadow-indigo-900/50 relative z-10 group-hover:rotate-6 transition-transform">
            <MonitorSmartphone className="w-16 h-16 text-white" />
          </div>
          
          <div className="text-center relative z-10">
            <h2 className="text-3xl font-bold text-white mb-2">POS System</h2>
            <p className="text-indigo-200/70 text-sm">Cashier & Quick Entry</p>
          </div>
        </button>
      </div>

      <div className="mt-12 text-slate-500 text-sm">
        v2.8.0 • Multi-Shop Supported
      </div>
    </div>
  );
};
