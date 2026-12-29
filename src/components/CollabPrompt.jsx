import { useEffect, useRef, useState } from "react";
import { profile, socials } from "../data";

// A small "let's work together" prompt: a pill button in the corner that opens a card with the quickest ways to get in touch.
export default function CollabPrompt() {
  const [open, setOpen] = useState(false);
  const linkedin = socials.find((s) => s.name === "LinkedIn");
  const subject = encodeURIComponent("Let's collaborate");
  const closeRef = useRef(null);
  const [copied, setCopied] = useState(false);
  // jump to the contact form on the monitor at the end of the page
  const toForm = () => { setOpen(false); document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }); };
  const copyEmail = () => navigator.clipboard?.writeText(profile.email).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); });

  // Offer it once per visit, after the visitor has had time to look around (never again once they have seen it)
  useEffect(() => {
    if (sessionStorage.getItem("collab-seen")) return;
    const id = window.setTimeout(() => {
      sessionStorage.setItem("collab-seen", "1");
      setOpen(true);
    }, 45000);
    return () => window.clearTimeout(id);
  }, []);

  // Escape closes the card, and focus moves into it so keyboard users land on the close button
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" className="collab-pill" onClick={() => { sessionStorage.setItem("collab-seen", "1"); setOpen(true); }} aria-haspopup="dialog">
        <span aria-hidden="true">🤝</span> Let&rsquo;s collaborate
      </button>
      {open && (
        <div className="collab-backdrop" onClick={() => setOpen(false)}>
          <div className="collab-card" role="dialog" aria-modal="true" aria-labelledby="collab-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" ref={closeRef} className="collab-close" onClick={() => setOpen(false)} aria-label="Close">&times;</button>
            <h2 id="collab-title">Want to collaborate or connect?</h2>
            <p>I&rsquo;m open to internships, entry-level roles and interesting side projects. Pick whichever is easiest for you.</p>
            <div className="collab-actions">
              <a className="collab-btn primary" href={`mailto:${profile.email}?subject=${subject}`}>Email me</a>
              {linkedin && <a className="collab-btn" href={linkedin.href} target="_blank" rel="noreferrer">LinkedIn</a>}
              <button type="button" className="collab-btn" onClick={toForm}>Use the form</button>
              <button type="button" className="collab-btn" onClick={copyEmail}>{copied ? "Copied!" : "Copy email"}</button>
              <a className="collab-btn" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
