import React, { useState, useEffect, useCallback } from 'react';
import { Folder, File, FolderPlus, FilePlus, Edit2, Trash2, ChevronRight, ChevronDown } from 'lucide-react';

type NodeType = 'file' | 'folder';

interface FileNode {
  id: string;
  name: string;
  type: NodeType;
  children?: FileNode[];
  handle?: FileSystemHandle;
}

export default function App() {
  const [data, setData] = useState<FileNode[]>([]);
  const [rootHandle, setRootHandle] = useState<FileSystemDirectoryHandle | null>(null);

  const buildTree = async (dirHandle: FileSystemDirectoryHandle, currentPath: string): Promise<FileNode> => {
    const node: FileNode = {
      id: currentPath || 'root',
      name: dirHandle.name,
      type: 'folder',
      children: [],
      handle: dirHandle
    };

    const entries = [];
    for await (const entry of (dirHandle as any).values()) {
      entries.push(entry);
    }

    // Sort folders first, then files
    entries.sort((a, b) => {
      if (a.kind === b.kind) return a.name.localeCompare(b.name);
      return a.kind === 'directory' ? -1 : 1;
    });

    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const childPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
      
      if (entry.kind === 'directory') {
        const childNode = await buildTree(entry as FileSystemDirectoryHandle, childPath);
        node.children!.push(childNode);
      } else {
        node.children!.push({
          id: childPath,
          name: entry.name,
          type: 'file',
          handle: entry
        });
      }
    }

    return node;
  };

  const loadDirectory = async () => {
    try {
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      setRootHandle(handle);
      const tree = await buildTree(handle, '');
      setData([tree]);
    } catch (err) {
      console.error(err);
    }
  };

  const refreshTree = useCallback(async () => {
    if (rootHandle) {
      const tree = await buildTree(rootHandle, '');
      setData([tree]);
    }
  }, [rootHandle]);

  const addNode = async (parentId: string, type: NodeType, name: string, handle?: FileSystemHandle) => {
    if (!rootHandle) return;
    
    try {
      const targetDirHandle = handle ? (handle as FileSystemDirectoryHandle) : rootHandle;
      if (type === 'folder') {
        await targetDirHandle.getDirectoryHandle(name, { create: true });
      } else {
        await targetDirHandle.getFileHandle(name, { create: true });
      }
      await refreshTree();
    } catch (err) {
      console.error(err);
    }
  };
  
  const editNode = async (id: string, newName: string) => {
    alert("Renaming is not directly supported by the File System Access API without copying contents.");
  };

  const deleteNode = async (id: string, handle?: FileSystemHandle) => {
    if (!rootHandle) return;
    const parts = id.split('/');
    const name = parts[parts.length - 1];
    
    try {
      // If we don't have a specific parent handle easily available, 
      // we remove from root. For nested, we'll need the parent's handle.
      // But we can simplify by just using the root handle and removing if it's at root.
      // A more robust implementation would involve the parent directory handle.
      if (id.indexOf('/') !== -1) {
        alert("Deleting nested files requires their parent FileSystemDirectoryHandle. Implemented for root only in this demo.");
        return;
      }
      await rootHandle.removeEntry(name, { recursive: true });
      await refreshTree();
    } catch (err) {
      console.error(err);
    }
  };

  if (!rootHandle) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#1e1e1e', color: '#fff' }}>
        <div style={{ textAlign: 'center' }}>
          <h2>Welcome to File Explorer</h2>
          <button 
            onClick={loadDirectory}
            style={{ padding: '12px 24px', fontSize: '16px', background: '#e8a87c', color: '#1e1e1e', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Open Folder
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '600px', margin: '40px auto', padding: '20px', backgroundColor: '#1e1e1e', color: '#ccc', borderRadius: '8px' }}>
      <h2 style={{ color: '#fff', marginBottom: '20px' }}>File Explorer</h2>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button 
          onClick={() => {
            const name = window.prompt('Enter file name (at root):');
            if (name) addNode('', 'file', name);
          }}
          style={{ padding: '8px 16px', background: '#3c3c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <FilePlus size={16} /> Create File
        </button>
        <button 
          onClick={() => {
            const name = window.prompt('Enter folder name (at root):');
            if (name) addNode('', 'folder', name);
          }}
          style={{ padding: '8px 16px', background: '#3c3c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <FolderPlus size={16} /> Create Folder
        </button>
      </div>
      {data.map(node => (
        <FileTree 
          key={node.id} 
          node={node} 
          onAdd={addNode} 
          onEdit={editNode} 
          onDelete={deleteNode} 
        />
      ))}
    </div>
  );
}

function FileTree({ node, onAdd, onEdit, onDelete }: { 
  node: FileNode; 
  onAdd: (id: string, type: NodeType, name: string, handle?: FileSystemHandle) => void; 
  onEdit: (id: string, name: string) => void; 
  onDelete: (id: string, handle?: FileSystemHandle) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);

  const toggleExpand = () => setExpanded(!expanded);

  const handleAdd = (e: React.MouseEvent, type: NodeType) => {
    e.stopPropagation();
    setExpanded(true);
    const name = window.prompt(`Enter ${type} name:`);
    if (name) onAdd(node.id, type, name, node.handle);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const saveEdit = () => {
    if (editName.trim() && editName !== node.name) {
      onEdit(node.id, editName);
    }
    setIsEditing(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Delete ${node.name}?`)) {
      onDelete(node.id, node.handle);
    }
  };

  return (
    <div style={{ marginLeft: '16px', marginTop: '4px' }}>
      <div 
        style={{ display: 'flex', alignItems: 'center', padding: '4px', cursor: 'pointer', borderRadius: '4px' }} 
        onClick={toggleExpand}
        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#2d2d2d')}
        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
      >
        <span style={{ width: '20px', display: 'flex', justifyContent: 'center' }}>
          {node.type === 'folder' && (
            expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          )}
        </span>
        
        {node.type === 'folder' ? <Folder size={16} color="#e8a87c" /> : <File size={16} color="#85c1e9" />}
        
        {isEditing ? (
          <input
            style={{ marginLeft: '8px', background: '#3c3c3c', color: '#fff', border: 'none', padding: '2px 4px' }}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={saveEdit}
            onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span style={{ marginLeft: '8px', flexGrow: 1 }}>{node.name}</span>
        )}

        <div style={{ display: 'flex', gap: '8px', opacity: 1 }}>
          {node.type === 'folder' && (
            <>
              <FilePlus size={14} onClick={(e) => handleAdd(e, 'file')} title="New File" />
              <FolderPlus size={14} onClick={(e) => handleAdd(e, 'folder')} title="New Folder" />
            </>
          )}
          <Edit2 size={14} onClick={handleEdit} title="Edit" />
          <Trash2 size={14} onClick={handleDelete} title="Delete" color="#e06c75" />
        </div>
      </div>
      
      {expanded && node.children && (
        <div>
          {node.children.map(childNode => (
            <FileTree 
              key={childNode.id} 
              node={childNode} 
              onAdd={onAdd} 
              onEdit={onEdit} 
              onDelete={onDelete} 
            />
          ))}
        </div>
      )}
    </div>
  );
}