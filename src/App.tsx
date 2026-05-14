import React, { useState, useEffect } from 'react';
import { Folder, File, FolderPlus, FilePlus, Edit2, Trash2, ChevronRight, ChevronDown } from 'lucide-react';

type NodeType = 'file' | 'folder';

interface FileNode {
  id: string;
  name: string;
  type: NodeType;
  children?: FileNode[];
}

export default function App() {
  const [data, setData] = useState<FileNode[]>([]);

  const fetchFiles = () => {
    fetch('/api/fs')
      .then(res => res.json())
      .then(data => setData(data))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    fetchFiles();

    const ws = new WebSocket(`ws://${window.location.host}/fs-ws`);
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'update') {
        fetchFiles();
      }
    };

    return () => ws.close();
  }, []);

  const addNode = async (parentId: string, type: NodeType, name: string) => {
    const parentPath = parentId === 'root' ? '' : parentId;
    const targetPath = parentPath ? `${parentPath}/${name}` : name;
    
    await fetch('/api/fs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetPath, type })
    });
  };
  
  const editNode = async (id: string, newName: string) => {
    const parts = id.split('/');
    parts.pop(); // remove old name
    const parentPath = parts.join('/');
    const newPath = parentPath ? `${parentPath}/${newName}` : newName;
    
    await fetch('/api/fs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldPath: id === 'root' ? '' : id, newPath })
    });
  };

  const deleteNode = async (id: string) => {
    await fetch('/api/fs', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetPath: id === 'root' ? '' : id })
    });
  };

  return (
    <div style={{ maxWidth: '600px', margin: '40px auto', padding: '20px', backgroundColor: '#1e1e1e', color: '#ccc', borderRadius: '8px' }}>
      <h2 style={{ color: '#fff', marginBottom: '20px' }}>File Explorer</h2>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button 
          onClick={() => {
            const name = window.prompt('Enter file name (at root):');
            if (name) addNode('root', 'file', name);
          }}
          style={{ padding: '8px 16px', background: '#3c3c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <FilePlus size={16} /> Create File
        </button>
        <button 
          onClick={() => {
            const name = window.prompt('Enter folder name (at root):');
            if (name) addNode('root', 'folder', name);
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
  onAdd: (id: string, type: NodeType, name: string) => void; 
  onEdit: (id: string, name: string) => void; 
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);

  const toggleExpand = () => setExpanded(!expanded);

  const handleAdd = (e: React.MouseEvent, type: NodeType) => {
    e.stopPropagation();
    setExpanded(true);
    const name = window.prompt(`Enter ${type} name:`);
    if (name) onAdd(node.id, type, name);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const saveEdit = () => {
    if (editName.trim()) {
      onEdit(node.id, editName);
    }
    setIsEditing(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Delete ${node.name}?`)) {
      onDelete(node.id);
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