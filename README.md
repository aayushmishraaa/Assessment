# 📂 File Explorer Web App

A browser-based file explorer built with React and TypeScript, leveraging the modern **File System Access API**. 

This project was built for the **StoreboxAI** Frontend Engineering Assessment.

## ✨ Features

- **Native File System Access:** Securely opens and reads a local directory straight from the browser—no backend or Node.js server required.
- **Nested Directory Tree:** Recursively renders folders and files in a clean, VS Code-like UI.
- **Create Files & Folders:** Allows creating new files and folders dynamically within the opened directory directly onto your machine's hard drive.
- **Delete Files:** Remove files via the web interface.
- **Zero Backend Required:** Fully static architecture, meaning it can be deployed seamlessly to GitHub Pages, Vercel, or Netlify and still interact with local files securely.

## 🛠️ Tech Stack

- **Framework:** [React 18](https://react.dev/)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Build Tool:** [Vite](https://vitejs.dev/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Browser API:** [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API)

## 🚀 Getting Started

Follow these steps to run the application locally:

### 1. Clone the repository
```bash
git clone <your-repo-link>
cd Assessment
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start the development server
```bash
npm run dev
```

### 4. Build for deployment
```bash
npm run build
npm run preview
```

## 🧠 Architecture Decisions

- **Why the File System Access API?** Requirements stated it should work even when statically hosted (like on GitHub pages). Having a Node.js `fs` + `ws` backend would break in a completely serverless hosting environment. The Native Browser File System API circumvents this limitation entirely while providing deep, secure local filesystem manipulation.
- **Recursive Components:** The `FileTree` component is built recursively. The depth of folders is virtually infinite and gracefully handles varying folder sizes.

## 📝 Notes on Browser Limitations
*The File System Access API currently limits seamless direct renaming operations natively (requiring copying the file buffers to a new file and deleting the old one). Out of simplicity for the scope of the assessment, renaming has limited integration compared to structural creation/deletion.*

---
*Built with ❤️ for the StoreboxAI Assessment*
