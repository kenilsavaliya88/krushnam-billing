'use client';
export default function Modal({ title, onClose, onSave, saveLabel = 'Save', saving = false, children }) {
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-head"><span>{title}</span><button onClick={onClose} aria-label="Close">&times;</button></div>
        <div className="form-grid">{children}</div>
        <div className="modal-foot">
          <button className="btn secondary" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={onSave} disabled={saving}>{saving ? 'Saving…' : saveLabel}</button>
        </div>
      </div>
    </div>
  );
}
