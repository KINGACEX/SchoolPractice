import { CloudUpload, FileText, FolderOpen, LockKeyhole, Search, ShieldCheck, Sparkles } from "lucide-react";

const supportedFormats = "PDF, DOCX, DOC, TXT, PNG, JPG, JPEG";

export default function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="ACE File Portal home">
          <span className="brand-mark">A</span>
          <span>ACE <b>FILE PORTAL</b></span>
        </a>
        <span className="private-pill"><LockKeyhole size={14} /> Private workspace</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><Sparkles size={14} /> YOUR LEARNING LIBRARY</div>
        <h1>Every resource.<br /><span>One organised place.</span></h1>
        <p className="intro">A dedicated space for your notes, worksheets, past questions and study materials.</p>
      </section>

      <section className="notice" role="status">
        <div className="notice-icon"><ShieldCheck size={20} /></div>
        <div>
          <strong>Secure setup in progress</strong>
          <p>File uploads and account access are intentionally disabled until server-side authentication and private storage are configured and tested.</p>
        </div>
      </section>

      <section className="workspace">
        <div className="section-heading">
          <div>
            <h2>Your files</h2>
            <p>Files you add will appear here.</p>
          </div>
          <span className="count">0 FILES</span>
        </div>

        <div className="toolbar">
          <label className="search">
            <Search size={17} />
            <input type="search" placeholder="Search your library" disabled aria-label="Search your library" />
          </label>
          <button className="folder-button" type="button" disabled><FolderOpen size={16} /> Folders</button>
        </div>

        <div className="empty-state">
          <div className="upload-art"><CloudUpload size={34} strokeWidth={1.5} /></div>
          <h3>Your library is ready for its first file</h3>
          <p>Once secure sign-in and storage are connected, you’ll be able to upload and organise your learning materials here.</p>
          <button className="upload-button" type="button" disabled><CloudUpload size={17} /> Upload files</button>
          <span className="format-note">Supported formats planned: {supportedFormats}</span>
        </div>
      </section>

      <section className="feature-row">
        <article><LockKeyhole size={18} /><div><b>Private by default</b><span>Only authorised access</span></div></article>
        <article><FileText size={18} /><div><b>Study-ready formats</b><span>Documents and images</span></div></article>
        <article><ShieldCheck size={18} /><div><b>Protected storage</b><span>Server-checked access</span></div></article>
      </section>

      <footer>ACE FILE PORTAL <span>·</span> DEVELOPMENT PREVIEW <span>·</span> NOT DEPLOYED</footer>
    </main>
  );
}
