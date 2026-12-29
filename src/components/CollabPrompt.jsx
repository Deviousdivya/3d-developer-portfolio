import { useState } from "react";
import { profile, socials } from "../data";

// A small "let's work together" prompt: a pill button in the corner that opens a card with the quickest ways to get in touch.
export default function CollabPrompt() {
  const [open, setOpen] = useState(false);
  const linkedin = socials.find((s) => s.name === "LinkedIn");
  const subject = encodeURIComponent("Let's collaborate");

  return (
    <>
      <button type="button" className="collab-pill" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span aria-hidden="true">🤝</span> Let&rsquo;s collaborate
      </button>
      {open && (
        <div className="collab-backdrop" onClick={() => setOpen(false)}>
          <div className="collab-card" role="dialog" aria-modal="true" aria-labelledby="collab-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="collab-close" onClick={() => setOpen(false)} aria-label="Close">&times;</button>
            <h2 id="collab-title">Want to collaborate or connect?</h2>
            <p>I&rsquo;m open to internships, entry-level roles and interesting side projects. Pick whichever is easiest for you.</p>
            <div className="collab-actions">
              <a className="collab-btn primary" href={`mailto:${profile.email}?subject=${subject}`}>Email me</a>
              {linkedin && <a className="collab-btn" href={linkedin.href} target="_blank" rel="noreferrer">LinkedIn</a>}
              <a className="collab-btn" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
