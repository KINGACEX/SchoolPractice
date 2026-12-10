import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CloudUpload, Download, FileImage, FileText, FolderOpen, LockKeyhole, RefreshCw, Search, ShieldCheck, Trash2, X, LogOut, HardDrive } from "lucide-react";

type PortalFile = { id: string; name: string; mimeType: string; size: number; createdTime: string };
type GoogleTokenClient = { requestAccessToken: (options?: { prompt?: string }) => void };
type GoogleIdentity = { accounts: { oauth2: { initTokenClient: (options: { client_id: string; scope: string; callback: (response: { access_token?: string; expires_in?: number; error?: string }) => void; error_callback?: (error: { type?: string; message?: string }) => void }) => GoogleTokenClient; revoke: (token: string, callback?: () => void) => void } } };
declare global { interface Window { google?: GoogleIdentity } }

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ACCEPTED = ".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg";
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const FOLDER_NAME = "ACE File Portal";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}
function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}
function FileGlyph({ mimeType }: { mimeType: string }) {
  return mimeType.startsWith("image/") ? <FileImage size={19} /> : <FileText size={19} />;
}
function driveHeaders(token: string): HeadersInit {
  return { Authorization: "Bearer " + token };
}
async function driveJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({})) as { error?: { message?: string } };
  if (!response.ok) throw new Error(body.error?.message || "Google Drive request failed (" + response.status + ").");
  return body as T;
}
async function getOrCreateFolder(token: string): Promise<string> {
  const query = encodeURIComponent("name = '" + FOLDER_NAME + "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false");
  const search = await driveJson<{ files?: Array<{ id: string }> }>(await fetch("https://www.googleapis.com/drive/v3/files?q=" + query + "&fields=files(id)&pageSize=10", { headers: driveHeaders(token) }));
  if (search.files?.[0]?.id) return search.files[0].id;
  const created = await driveJson<{ id: string }>(await fetch("https://www.googleapis.com/drive/v3/files?fields=id", {
    method: "POST", headers: { ...driveHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" })
  }));
  return created.id;
}
async function listDriveFiles(token: string, folderId: string): Promise<PortalFile[]> {
  const query = encodeURIComponent("'" + folderId + "' in parents and trashed = false");
  const data = await driveJson<{ files?: PortalFile[] }>(await fetch("https://www.googleapis.com/drive/v3/files?q=" + query + "&orderBy=createdTime desc&pageSize=100&fields=files(id,name,mimeType,size,createdTime)", { headers: driveHeaders(token) }));
  return data.files ?? [];
}
async function uploadDriveFile(token: string, folderId: string, file: File, onProgress: (value: number) => void): Promise<void> {
  const metadata = { name: file.name, mimeType: file.type || "application/octet-stream", parents: [folderId] };
  const boundary = "ace_portal_" + crypto.randomUUID().replaceAll("-", "");
  const body = new Blob([
    "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n",
    JSON.stringify(metadata) + "\r\n--" + boundary + "\r\nContent-Type: " + metadata.mimeType + "\r\n\r\n",
    file,
    "\r\n--" + boundary + "--"
  ]);
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id");
    xhr.setRequestHeader("Authorization", "Bearer " + token);
    xhr.setRequestHeader("Content-Type", "multipart/related; boundary=" + boundary);
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) { onProgress(100); resolve(); return; }
      let message = "Google Drive upload failed (" + xhr.status + ").";
      try { message = JSON.parse(xhr.responseText).error?.message || message; } catch { /* retain status message */ }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Network error during upload. Your original file remains on this device."));
    xhr.onabort = () => reject(new Error("Upload was interrupted. Your original file remains on this device."));
    xhr.send(body);
  });
}
async function downloadDriveFile(token: string, file: PortalFile): Promise<void> {
  const response = await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(file.id) + "?alt=media", { headers: driveHeaders(token) });
  if (!response.ok) await driveJson(response);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = file.name; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  URL.revokeObjectURL(url);
}
async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  const response = await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(fileId), { method: "DELETE", headers: driveHeaders(token) });
  if (!response.ok && response.status !== 204) await driveJson(response);
}

export default function App() {
  const [files, setFiles] = useState<PortalFile[]>([]);
  const [authState, setAuthState] = useState<"checking" | "signed-out" | "ready" | "unconfigured" | "error">("checking");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [uploadingName, setUploadingName] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const tokenClient = useRef<GoogleTokenClient | null>(null);
  const pendingToken = useRef<((value: string | null, error?: string) => void) | null>(null);

  useEffect(() => {
    if (!CLIENT_ID) { setAuthState("unconfigured"); return; }
    const initialiseGoogle = () => {
      if (!window.google?.accounts?.oauth2) {
        setAuthState("error");
        setMessage("Google sign-in could not initialise. Check your connection and reload.");
        return;
      }
      tokenClient.current = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID, scope: DRIVE_SCOPE,
        callback: response => {
          if (response.error || !response.access_token) {
            pendingToken.current?.(null, response.error || "Google authorization was not completed.");
            pendingToken.current = null;
            setBusy(false);
            setAuthState("signed-out");
            setMessage(response.error || "Google authorization was not completed.");
            return;
          }
          setToken(response.access_token);
          pendingToken.current?.(response.access_token);
          pendingToken.current = null;
        },
        error_callback: error => { setBusy(false); setAuthState("signed-out"); setMessage(error.message || "Google sign-in was cancelled."); }
      });
      setAuthState("signed-out");
    };
    if (window.google?.accounts?.oauth2) { initialiseGoogle(); return; }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = initialiseGoogle;
    script.onerror = () => { setAuthState("error"); setMessage("Google sign-in could not load. Check your connection and reload."); };
    document.head.appendChild(script);
  }, []);

  const loadFiles = useCallback(async (activeToken: string, activeFolder: string) => {
    const items = await listDriveFiles(activeToken, activeFolder);
    setFiles(items);
  }, []);

  async function signIn() {
    if (!tokenClient.current) { setMessage("Google sign-in is not configured yet."); return; }
    setBusy(true); setMessage("");
    try {
      const activeToken = await new Promise<string>((resolve, reject) => {
        pendingToken.current = (value, error) => {
          if (error || !value) reject(new Error(error || "Google authorization was not completed."));
          else resolve(value);
        };
        try { tokenClient.current?.requestAccessToken({ prompt: "consent" }); }
        catch (error) { pendingToken.current = null; reject(error); }
        window.setTimeout(() => {
          if (pendingToken.current) {
            const finish = pendingToken.current;
            pendingToken.current = null;
            finish(null, "Google sign-in timed out. Please retry.");
          }
        }, 60000);
      });
      const folder = await getOrCreateFolder(activeToken);
      setFolderId(folder);
      await loadFiles(activeToken, folder);
      setAuthState("ready");
      setMessage("Connected to your Google Drive. Files stay in your Drive account.");
    } catch (error) {
      setAuthState("signed-out");
      setMessage(error instanceof Error ? error.message : "Could not connect to Google Drive.");
    } finally { setBusy(false); }
  }

  function signOut() {
    if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token);
    setToken(null); setFolderId(null); setFiles([]); setAuthState("signed-out"); setMessage("Disconnected. Your files remain in Google Drive.");
  }

  async function uploadSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []); event.target.value = "";
    if (!selected.length || !token || !folderId) return;
    if (selected.length > 1) { setMessage("Upload one file at a time."); return; }
    const file = selected[0];
    if (file.size > MAX_FILE_BYTES) { setMessage("This file exceeds the 20 MiB app limit."); return; }
    if (file.size === 0) { setMessage("Empty files cannot be uploaded."); return; }
    setBusy(true); setUploadingName(file.name); setProgress(10); setMessage("");
    try {
      await uploadDriveFile(token, folderId, file, setProgress);
      setProgress(100); await loadFiles(token, folderId); setMessage("Upload complete. The file is stored in your Google Drive.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed. Your original file remains on this device."); }
    finally { setBusy(false); setUploadingName(""); setProgress(0); }
  }

  async function downloadFile(file: PortalFile) {
    if (!token) return;
    setBusy(true); setMessage("");
    try { await downloadDriveFile(token, file); setMessage("Download started. You can now attach the file in ChatGPT when uploads are available."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Download failed."); }
    finally { setBusy(false); }
  }

  async function removeFile(file: PortalFile) {
    if (!token || !window.confirm("Permanently delete “" + file.name + "” from your Google Drive?")) return;
    setBusy(true); setMessage("");
    try { await deleteDriveFile(token, file.id); setFiles(current => current.filter(item => item.id !== file.id)); setMessage("File deleted from your Google Drive."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not delete this file."); }
    finally { setBusy(false); }
  }

  const filteredFiles = useMemo(() => files.filter(file => file.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())), [files, query]);
  const totalBytes = useMemo(() => files.reduce((sum, file) => sum + Number(file.size || 0), 0), [files]);
  const ready = authState === "ready";

  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="./" aria-label="ACE File Portal home"><span className="brand-mark">A</span><span>ACE <b>FILE PORTAL</b></span></a>
      <div className="header-actions"><span className="private-pill"><LockKeyhole size={14} /> {ready ? "Private Drive" : "Personal workspace"}</span>{ready && <button className="signout-link" type="button" onClick={signOut}><LogOut size={14} /> Disconnect</button>}</div>
    </header>
    <section className="hero">
      <div className="eyebrow"><HardDrive size={14} /> PERSONAL ATTACHMENT LIBRARY</div>
      <h1>Your files.<br /><span>Ready when you need them.</span></h1>
      <p className="intro">Keep your own attachments in Google Drive. Download them to your phone whenever you are ready to add them to ChatGPT.</p>
    </section>

    {authState !== "ready" && <section className="notice" role="status">
      <div className="notice-icon"><ShieldCheck size={20} /></div><div>
        <strong>{authState === "checking" ? "Preparing secure access…" : authState === "signed-out" ? "Connect your Google Drive" : authState === "unconfigured" ? "Google sign-in needs setup" : "Google sign-in unavailable"}</strong>
        <p>{authState === "checking" ? "Loading the private Drive connection." : authState === "signed-out" ? "Only the files this app creates or manages are accessible. Your Drive files are not made public." : authState === "unconfigured" ? "The app is built, but its Google OAuth Client ID has not been configured. No files are uploaded until you connect your account." : message}</p>
        {authState === "signed-out" && <button className="inline-action connect-button" type="button" onClick={() => void signIn()} disabled={busy}><HardDrive size={15} /> {busy ? "Connecting…" : "Connect Google Drive"}</button>}
      </div>
    </section>}

    {ready && <section className="notice signed-in"><div className="notice-icon"><ShieldCheck size={20} /></div><div><strong>Google Drive connected</strong><p>Your portal files are stored in a dedicated “ACE File Portal” folder in your Drive and count toward your Drive storage.</p></div></section>}

    <section className="workspace">
      <div className="section-heading"><div><h2>Your files</h2><p>{ready ? files.length + " files · " + formatBytes(totalBytes) + " in your Drive" : "Connect Google Drive to load your personal files."}</p></div><span className="count">{ready ? files.length + " FILES" : "PRIVATE"}</span></div>
      <div className="toolbar">
        <form className="search" onSubmit={event => event.preventDefault()}><Search size={17} /><input type="search" placeholder="Search your library" value={query} onChange={event => setQuery(event.target.value)} disabled={!ready} aria-label="Search your library" />{query && <button className="clear-search" type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}</form>
        <button className="folder-button" type="button" disabled title="Files are grouped in your Google Drive folder"><FolderOpen size={16} /> Folder</button>
      </div>
      {ready && filteredFiles.length > 0 ? <div className="file-list">{filteredFiles.map(file => <article className="file-row" key={file.id}>
        <div className="file-glyph"><FileGlyph mimeType={file.mimeType || ""} /></div>
        <div className="file-info"><strong title={file.name}>{file.name}</strong><span>{formatBytes(Number(file.size || 0))} <i>·</i> {file.createdTime ? formatDate(file.createdTime) : "Date unavailable"}</span></div>
        <div className="file-actions"><button type="button" onClick={() => void downloadFile(file)} disabled={busy} aria-label={"Download " + file.name}><Download size={16} /></button><button type="button" onClick={() => void removeFile(file)} disabled={busy} aria-label={"Delete " + file.name}><Trash2 size={16} /></button></div>
      </article>)}</div> : <div className="empty-state">
        <div className="upload-art"><CloudUpload size={34} strokeWidth={1.5} /></div>
        <h3>{ready ? (query ? "No matching files" : "Your library is empty") : "Your library is waiting"}</h3>
        <p>{ready ? (query ? "Try another filename." : "Upload a document or image. It will be stored in your own Google Drive.") : "Connect your Google Drive to start storing and retrieving your attachments."}</p>
        <button className="upload-button" type="button" disabled={!ready || busy} onClick={() => fileInput.current?.click()}><CloudUpload size={17} /> Upload a file</button>
        <input ref={fileInput} className="visually-hidden" type="file" accept={ACCEPTED} onChange={uploadSelected} disabled={!ready || busy} />
        <span className="format-note">PDF, DOCX, DOC, TXT, PNG, JPG and JPEG · Maximum 20 MiB per file</span>
      </div>}
      {ready && filteredFiles.length > 0 && <div className="list-footer"><span>{busy ? uploadingName ? "Uploading " + uploadingName + "…" : "Working…" : "Stored in your Google Drive"}</span><button className="upload-button compact" type="button" disabled={busy} onClick={() => fileInput.current?.click()}><CloudUpload size={16} /> Upload file</button><input ref={fileInput} className="visually-hidden" type="file" accept={ACCEPTED} onChange={uploadSelected} disabled={busy} /></div>}
      {busy && uploadingName && <div className="upload-progress" role="status"><span>Uploading {uploadingName}: {progress}%</span><div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div className="progress-fill" style={{ width: progress + "%" }} /></div></div>}
      {message && <p className={"feedback " + (message.includes("complete") || message.includes("deleted") ? "success" : "")} role="status">{message}</p>}
    </section>

    <section className="feature-row">
      <article><LockKeyhole size={18} /><div><b>Private by default</b><span>No public file links</span></div></article>
      <article><FileText size={18} /><div><b>Study-ready formats</b><span>Documents and images</span></div></article>
      <article><ShieldCheck size={18} /><div><b>Your Drive storage</b><span>Your account, your files</span></div></article>
    </section>
    <footer>ACE FILE PORTAL <span>·</span> PERSONAL USE <span>·</span> GOOGLE DRIVE STORAGE</footer>
  </main>;
}
