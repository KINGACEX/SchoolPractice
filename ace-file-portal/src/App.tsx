import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CloudUpload, Download, FileImage, FileText, FolderOpen, LockKeyhole, RefreshCw, Search, ShieldCheck, Share2, Sparkles, Trash2, X, Copy } from "lucide-react";

type PortalFile = { id: string; name: string; contentType: string; size: number; uploadedAt: string };
type ApiError = { error?: string };
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ACCEPTED = ".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg";

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({})) as T & ApiError;
  if (!response.ok) throw new Error(body.error || "Request failed (" + response.status + ").");
  return body;
}
function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}
function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}
function FileGlyph({ contentType }: { contentType: string }) {
  return contentType.startsWith("image/") ? <FileImage size={19} /> : <FileText size={19} />;
}

export default function App() {
  const [files, setFiles] = useState<PortalFile[]>([]);
  const [email, setEmail] = useState<string | null>(null);
  const [authState, setAuthState] = useState<"checking" | "ready" | "signed-out" | "unconfigured" | "error">("checking");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [uploadingName, setUploadingName] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [shareUrl, setShareUrl] = useState("");
  const [shareFileId, setShareFileId] = useState<string | null>(null);
  const [shareExpiresAt, setShareExpiresAt] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadFiles = useCallback(async (term = "") => {
    const params = term ? "?q=" + encodeURIComponent(term) : "";
    const response = await fetch("/api/files" + params, { credentials: "same-origin" });
    const data = await readJson<{ files: PortalFile[] }>(response);
    setFiles(data.files);
  }, []);

  const initialise = useCallback(async () => {
    setAuthState("checking");
    try {
      const response = await fetch("/api/me", { credentials: "same-origin" });
      if (response.status === 401) { setAuthState("signed-out"); return; }
      if (response.status === 503) { setAuthState("unconfigured"); return; }
      const data = await readJson<{ authenticated: boolean; email: string | null }>(response);
      setEmail(data.email);
      await loadFiles();
      setAuthState("ready");
      setMessage("");
    } catch (error) {
      setAuthState("error");
      setMessage(error instanceof Error ? error.message : "Could not connect to the portal API.");
    }
  }, [loadFiles]);

  useEffect(() => { void initialise(); }, [initialise]);
  const totalBytes = useMemo(() => files.reduce((sum, file) => sum + file.size, 0), [files]);
  const isReady = authState === "ready";

  async function uploadSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selected.length) return;
    if (selected.length > 1) { setMessage("Upload one file at a time for now."); return; }
    const file = selected[0];
    if (file.size > MAX_FILE_BYTES) { setMessage("This file exceeds the 20 MiB limit."); return; }
    if (file.size === 0) { setMessage("Empty files cannot be uploaded."); return; }
    setBusy(true); setUploadingName(file.name); setMessage("");
    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/files");
        xhr.withCredentials = true;
        xhr.setRequestHeader("content-type", file.type || "application/octet-stream");
        xhr.setRequestHeader("x-file-name", encodeURIComponent(file.name));
        xhr.upload.onprogress = event => {
          if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
        };
        xhr.onload = () => {
          let result: ApiError = {};
          try { result = JSON.parse(xhr.responseText) as ApiError; } catch { /* non-JSON response */ }
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(result.error || "Upload failed (" + xhr.status + ")."));
        };
        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.send(file);
      });
      await loadFiles(searchTerm);
      setMessage("Upload complete.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed. Please retry.");
    } finally { setBusy(false); setUploadingName(""); setUploadProgress(0); }
  }

  async function deleteFile(file: PortalFile) {
    if (!window.confirm("Delete “" + file.name + "” permanently?")) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/files/" + file.id, { method: "DELETE", credentials: "same-origin" });
      if (!response.ok && response.status !== 204) await readJson<ApiError>(response);
      setFiles(current => current.filter(item => item.id !== file.id));
      if (shareFileId === file.id) { setShareUrl(""); setShareFileId(null); setShareExpiresAt(null); }
      setMessage("File deleted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete this file.");
    } finally { setBusy(false); }
  }

  async function createShare(file: PortalFile) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/files/" + file.id + "/share", { method: "POST", credentials: "same-origin" });
      const data = await readJson<{ url: string; expiresAt: string }>(response);
      setShareUrl(data.url); setShareFileId(file.id); setShareExpiresAt(data.expiresAt);
      try {
        await navigator.clipboard.writeText(data.url);
        setMessage("Share link copied. Anyone with the link can download this file until it expires.");
      } catch {
        setMessage("Share link created. Copy it from the link panel below.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create a share link.");
    } finally { setBusy(false); }
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setMessage("Share link copied.");
    } catch {
      setMessage("Clipboard access is unavailable. Select the link and copy it manually.");
    }
  }

  async function revokeShare() {
    if (!shareFileId) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/files/" + shareFileId + "/share", { method: "DELETE", credentials: "same-origin" });
      if (!response.ok && response.status !== 204) await readJson<ApiError>(response);
      setShareUrl(""); setShareFileId(null); setShareExpiresAt(null);
      setMessage("Share link revoked.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not revoke the share link.");
    } finally { setBusy(false); }
  }

  async function searchFiles(event: React.FormEvent) {
    event.preventDefault();
    const term = query.trim(); setSearchTerm(term); setBusy(true);
    try { await loadFiles(term); setMessage(""); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Search failed."); }
    finally { setBusy(false); }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="ACE File Portal home"><span className="brand-mark">A</span><span>ACE <b>FILE PORTAL</b></span></a>
        <div className="header-actions"><span className="private-pill"><LockKeyhole size={14} /> {isReady ? "Private workspace" : "Private access"}</span>{isReady && <a className="signout-link" href="/cdn-cgi/access/logout">Sign out</a>}</div>
      </header>

      <section className="hero">
        <div className="eyebrow"><Sparkles size={14} /> YOUR LEARNING LIBRARY</div>
        <h1>Every resource.<br /><span>One organised place.</span></h1>
        <p className="intro">A dedicated space for your notes, worksheets, past questions and study materials.</p>
      </section>

      {authState !== "ready" && <section className="notice" role="status">
        <div className="notice-icon"><ShieldCheck size={20} /></div><div>
          <strong>{authState === "checking" ? "Checking secure access…" : authState === "signed-out" ? "Sign-in required" : authState === "unconfigured" ? "Secure services are not configured" : "Portal connection unavailable"}</strong>
          <p>{authState === "checking" ? "Verifying your session before loading your private library." : authState === "signed-out" ? "Sign in through the Cloudflare Access login page, then return to this portal." : authState === "unconfigured" ? "The API is waiting for approved Cloudflare Access, D1 and private R2 configuration. Uploads remain unavailable." : (message || "The portal could not verify access.")}</p>
          {authState === "error" && <button className="inline-action" onClick={() => void initialise()}><RefreshCw size={14} /> Retry</button>}
        </div>
      </section>}

      {isReady && <section className="notice signed-in"><div className="notice-icon"><ShieldCheck size={20} /></div><div>
        <strong>Private session verified</strong><p>{email ? "Signed in as " + email + ". Your files are scoped to this account." : "Your authenticated session is active. File access is restricted to this account."}</p>
      </div></section>}

      <section className="workspace">
        <div className="section-heading"><div><h2>Your files</h2><p>{isReady ? files.length + " files · " + formatBytes(totalBytes) + " stored" : "Your private files will appear here after secure sign-in."}</p></div><span className="count">{isReady ? files.length + " FILES" : "PRIVATE"}</span></div>
        <div className="toolbar">
          <form className="search" onSubmit={searchFiles}><Search size={17} /><input type="search" placeholder="Search your library" value={query} onChange={event => setQuery(event.target.value)} disabled={!isReady || busy} aria-label="Search your library" />
            {query && <button className="clear-search" type="button" onClick={() => { setQuery(""); setSearchTerm(""); void loadFiles(); }} aria-label="Clear search"><X size={15} /></button>}
          </form>
          <button className="folder-button" type="button" disabled title="Folder organisation is planned"><FolderOpen size={16} /> Folders</button>
        </div>

        {isReady && files.length > 0 ? <div className="file-list">{files.map(file => <article className="file-row" key={file.id}>
          <div className="file-glyph"><FileGlyph contentType={file.contentType} /></div>
          <div className="file-info"><strong title={file.name}>{file.name}</strong><span>{formatBytes(file.size)} <i>·</i> {formatDate(file.uploadedAt)}</span></div>
          <div className="file-actions">
            {["application/pdf", "image/png", "image/jpeg"].includes(file.contentType) && <a href={"/api/files/" + file.id + "?preview=1"} target="_blank" rel="noreferrer" aria-label={"Preview " + file.name}>Preview</a>}
            <a href={"/api/files/" + file.id} aria-label={"Download " + file.name}><Download size={16} /></a>
            <button type="button" onClick={() => void createShare(file)} disabled={busy} aria-label={"Create share link for " + file.name}><Share2 size={16} /></button>
            <button type="button" onClick={() => void deleteFile(file)} disabled={busy} aria-label={"Delete " + file.name}><Trash2 size={16} /></button>
          </div>
        </article>)}</div> : <div className="empty-state">
          <div className="upload-art"><CloudUpload size={34} strokeWidth={1.5} /></div>
          <h3>{isReady ? "Your library is empty" : "Your library is ready"}</h3>
          <p>{isReady ? "Upload your first set of notes, worksheets or past questions." : "Secure access is checked before files are shown. No file data is stored in this browser."}</p>
          <button className="upload-button" type="button" disabled={!isReady || busy} onClick={() => fileInput.current?.click()}><CloudUpload size={17} /> Upload a file</button>
          <input ref={fileInput} className="visually-hidden" type="file" accept={ACCEPTED} onChange={uploadSelected} disabled={!isReady || busy} />
          <span className="format-note">PDF, DOCX, DOC, TXT, PNG, JPG and JPEG · Maximum 20 MiB per file</span>
        </div>}

        {isReady && files.length > 0 && <div className="list-footer">{busy && <span>{uploadingName ? "Uploading " + uploadingName + "…" : "Working…"}</span>}
          <button className="upload-button compact" type="button" disabled={busy} onClick={() => fileInput.current?.click()}><CloudUpload size={16} /> Upload file</button>
          <input ref={fileInput} className="visually-hidden" type="file" accept={ACCEPTED} onChange={uploadSelected} disabled={busy} />
        </div>}
        {shareUrl && <section className="share-panel" aria-label="Share link">
          <div><strong>Temporary share link created</strong><p>Anyone who has this link can download the file. It expires {shareExpiresAt ? new Date(shareExpiresAt).toLocaleString() : "after 24 hours"} unless you revoke it earlier.</p></div>
          <div className="share-link-row"><input readOnly value={shareUrl} aria-label="Share URL" /><button type="button" onClick={() => void copyShareLink()} disabled={busy}><Copy size={15} /> Copy</button></div>
          <button className="revoke-link" type="button" onClick={() => void revokeShare()} disabled={busy}>Revoke link</button>
        </section>}
        {busy && uploadingName && <div className="upload-progress" role="status"><span>Uploading {uploadingName}: {uploadProgress}%</span><div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress}><div className="progress-fill" style={{ width: uploadProgress + "%" }} /></div></div>}
        {message && <p className={"feedback " + (message.includes("complete") || message.includes("deleted") ? "success" : "")} role="status">{message}</p>}
      </section>

      <section className="feature-row">
        <article><LockKeyhole size={18} /><div><b>Private by default</b><span>Account-scoped access</span></div></article>
        <article><FileText size={18} /><div><b>Study-ready formats</b><span>Documents and images</span></div></article>
        <article><ShieldCheck size={18} /><div><b>Protected storage</b><span>Server-checked access</span></div></article>
      </section>
      <footer>ACE FILE PORTAL <span>·</span> DEVELOPMENT PREVIEW <span>·</span> NOT DEPLOYED</footer>
    </main>
  );
}
