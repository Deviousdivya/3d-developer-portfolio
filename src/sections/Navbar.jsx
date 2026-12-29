import { useEffect, useState } from "react";
import { profile } from "../data";
import { scrollToId } from "../smooth";

const links = [
  ["about", "About"],
  ["skills", "Stack"],
  ["projects", "Projects"],
  ["experience", "Experience"],
  ["contact", "Contact"],
];
const ids = ["home", ...links.map(([id]) => id)];

export default function Navbar() {
  const [active, setActive] = useState("home");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -45% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [open]);

  const go = (id) => (e) => {
    e.preventDefault();
    const wasOpen = open;
    setOpen(false);
    // let the overlay close before the page starts moving
    setTimeout(() => scrollToId(id), wasOpen ? 60 : 0);
  };

  return (
    <header className={"topbar" + (open ? " is-open" : "")}>
      <a href="#home" className="who" onClick={go("home")}>
        <span className="who-name">{profile.name}</span>
        <span className="who-role">full-stack developer, {profile.location.split(",")[0]}</span>
      </a>

      <nav className="topnav" aria-label="Sections">
        {links.map(([id, label]) => (
          <a key={id} href={"#" + id} className={active === id ? "on" : ""} onClick={go(id)}>
            {label}
          </a>
        ))}
        <a className="topnav-cv" href="/Divya_Bharat_Resume.pdf" download="Divya_Bharat_Resume.pdf">
          Résumé
        </a>
      </nav>

      <button className="menu-btn" aria-expanded={open} aria-controls="menu-sheet" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>

      <div id="menu-sheet" className="menu-sheet" aria-hidden={!open}>
        {links.map(([id, label], i) => (
          <a key={id} href={"#" + id} tabIndex={open ? 0 : -1} onClick={go(id)} style={{ transitionDelay: open ? `${80 + i * 50}ms` : "0ms" }}>
            {label}
          </a>
        ))}
        <a className="sheet-cv" tabIndex={open ? 0 : -1} href="/Divya_Bharat_Resume.pdf" download="Divya_Bharat_Resume.pdf">
          Résumé (PDF)
        </a>
      </div>
    </header>
  );
}
