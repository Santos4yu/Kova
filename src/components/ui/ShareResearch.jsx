import { Download, Share2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { makeShareCard } from "@/lib/share-card";

export function ShareResearch({ player, stat, line, games, caption }) {
  const dialog = useRef(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!preview) return;
    dialog.current.showModal();
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);
  const close = () => { dialog.current.close(); setPreview(null); setMessage(""); };
  const create = async () => {
    setBusy(true);
    setMessage("");
    try {
      const blob = await makeShareCard(player, stat, line, games, caption);
      setPreview({ blob, url: URL.createObjectURL(blob) });
    } catch { setMessage("Couldn't create the image. Try again."); }
    finally { setBusy(false); }
  };
  const download = () => {
    const link = document.createElement("a");
    link.href = preview.url;
    link.download = `kova-${player.id}-${stat}.png`;
    link.click();
  };
  const share = async () => {
    const file = new File([preview.blob], "kova-research.png", { type: "image/png" });
    if (!navigator.canShare?.({ files: [file] })) { download(); return; }
    try { await navigator.share({ files: [file], title: `${player.name} research` }); }
    catch (error) { if (error.name !== "AbortError") setMessage("Sharing unavailable. Use Download image."); }
  };
  return <>
    <button type="button" className="research-action" disabled={busy || !games.length} onClick={create}><Share2 size={16} />{busy ? "Creating…" : "Share"}</button>
    {!preview && message && <span role="status" className="action-error">{message}</span>}
    <dialog ref={dialog} className="share-dialog" aria-label="Share research image" onCancel={close} onClick={(event) => { if (event.target === dialog.current) close(); }}>
      {preview && <div className="share-dialog-body">
        <div className="share-dialog-head"><strong>Research card</strong><button type="button" className="research-action" aria-label="Close share preview" onClick={close}><X size={18} /></button></div>
        <img src={preview.url} alt={`${player.name} ${stat} research card`} />
        <div className="research-actions"><button type="button" className="research-action" onClick={download}><Download size={16} />Download image</button><button type="button" className="research-action" onClick={share}><Share2 size={16} />Share image</button></div>
        {message && <p role="status">{message}</p>}
      </div>}
    </dialog>
  </>;
}
