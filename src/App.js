
import React, {useEffect, useState, useRef} from 'react';
import { v4 as uuidv4 } from 'uuid';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { set, get, keys } from 'idb-keyval';
import Fuse from 'fuse.js';

const STORAGE_PREFIX = 'notes_v1_';

function saveNoteToIDB(note) {
  return set(STORAGE_PREFIX + note.id, note);
}

function loadAllNotes() {
  return keys().then(allKeys => {
    const noteKeys = allKeys.filter(k => typeof k === 'string' && k.startsWith(STORAGE_PREFIX));
    return Promise.all(noteKeys.map(k => get(k)));
  });
}

function exportNotes(notes) {
  const data = JSON.stringify(notes, null, 2);
  const blob = new Blob([data], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'notes_export.json'; a.click();
  URL.revokeObjectURL(url);
}

function importNotes(file, onComplete) {
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const arr = JSON.parse(e.target.result);
      for (const n of arr) {
        if (!n.id) n.id = uuidv4();
        await saveNoteToIDB(n);
      }
      onComplete && onComplete();
    } catch(err) {
      alert('Invalid JSON file');
    }
  };
  reader.readAsText(file);
}

export default function App(){
  const [notes, setNotes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState('');
  const [tagsFilter, setTagsFilter] = useState('');
  const quillRef = useRef(null);

  useEffect(()=>{ loadAllNotes().then(arr=>{ setNotes(arr.filter(Boolean)); if(arr.length) setSelectedId(arr[0].id); }); }, []);

  useEffect(()=>{ // build fuse
    // no-op here; search performed on demand
  }, [notes]);

  async function createNew(){
    const n = { id: uuidv4(), title: 'Untitled', content: '<p></p>', tags: [], createdAt: Date.now(), updatedAt: Date.now() };
    await saveNoteToIDB(n);
    setNotes(prev => [n, ...prev]);
    setSelectedId(n.id);
  }

  async function deleteNote(id){
    // simple deletion via clearing key
    await set(STORAGE_PREFIX + id, undefined);
    const remaining = notes.filter(n=>n.id!==id);
    setNotes(remaining);
    if(remaining.length) setSelectedId(remaining[0].id); else setSelectedId(null);
  }

  async function saveCurrent(updated){
    updated.updatedAt = Date.now();
    await saveNoteToIDB(updated);
    setNotes(prev => prev.map(n=>n.id===updated.id?updated:n));
  }

  function filteredNotes(){
    let list = notes.slice().reverse(); // newest first
    if(query){
      const fuse = new Fuse(list, { keys: ['title','content','tags'], threshold: 0.4 });
      list = fuse.search(query).map(r=>r.item);
    }
    if(tagsFilter){
      list = list.filter(n => (n.tags||[]).includes(tagsFilter));
    }
    return list;
  }

  const selected = notes.find(n=>n.id===selectedId) || null;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="header">
          <h3>Notes</h3>
          <div className="controls">
            <button onClick={createNew}>New</button>
          </div>
        </div>
        <input className="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search notes or tags..." />
        <div style={{marginTop:8}}>
          <label>Filter tag:</label>
          <input className="search" value={tagsFilter} onChange={e=>setTagsFilter(e.target.value)} placeholder="tag name" />
        </div>
        <div style={{marginTop:8}} className="toolbar">
          <button onClick={()=>exportNotes(notes)}>Export</button>
          <label style={{marginLeft:8}}>
            <input type="file" accept=".json" style={{display:'none'}} onChange={e=>importNotes(e.target.files[0], ()=>{ loadAllNotes().then(arr=>setNotes(arr.filter(Boolean))); })} />
            <span style={{cursor:'pointer'}}>Import</span>
          </label>
        </div>
        <div className="note-list">
          {filteredNotes().map(n=>(
            <div key={n.id} className={"note-item "+(n.id===selectedId?'active':'')} onClick={()=>setSelectedId(n.id)}>
              <strong>{n.title||'Untitled'}</strong>
              <div style={{marginTop:6}} dangerouslySetInnerHTML={{__html: (n.content||'').substring(0,120) }} />
              <div style={{marginTop:6}}>{(n.tags||[]).map(t=><span key={t} className="tag">{t}</span>)}</div>
            </div>
          ))}
        </div>
      </aside>

      <section className="editor">
        {!selected && <div style={{padding:20}}>Select or create a note</div>}
        {selected && <EditorPane note={selected} onSave={saveCurrent} onDelete={deleteNote} quillRef={quillRef} setNotes={setNotes} />}
      </section>
    </div>
  );
}

function EditorPane({note, onSave, onDelete, quillRef, setNotes}){
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tags, setTags] = useState(note.tags||[]);

  useEffect(()=>{ setTitle(note.title); setContent(note.content); setTags(note.tags||[]); }, [note.id]);

  function addTag(t){
    if(!t) return;
    if(tags.includes(t)) return;
    const next = [...tags, t];
    setTags(next);
    const updated = {...note, tags: next, title, content};
    onSave(updated);
  }

  function removeTag(t){
    const next = tags.filter(x=>x!==t);
    setTags(next);
    onSave({...note, tags: next, title, content});
  }

  function handleSave(){
    const updated = {...note, title, content, tags};
    onSave(updated);
    alert('Saved');
  }

  return (
    <div>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <input value={title} onChange={e=>setTitle(e.target.value)} style={{fontSize:20,width:'70%'}} />
        <div>
          <button onClick={handleSave}>Save</button>
          <button onClick={()=>onDelete(note.id)} style={{marginLeft:8}}>Delete</button>
        </div>
      </div>

      <div style={{marginTop:8}}>
        <ReactQuill ref={quillRef} theme="snow" value={content} onChange={setContent} style={{height:300}} />
      </div>

      <div style={{marginTop:8}}>
        <label>Add tag: </label>
        <input onKeyDown={e=>{ if(e.key==='Enter'){ addTag(e.target.value); e.target.value=''; } }} placeholder="type tag and press Enter" />
        <div style={{marginTop:8}}>{tags.map(t=>(<span key={t} className="tag" onClick={()=>removeTag(t)}>{t} ×</span>))}</div>
      </div>
    </div>
  );
}
