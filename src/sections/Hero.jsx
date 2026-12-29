import { motion, useScroll, useTransform } from "motion/react";
import { scrollToId } from "../smooth";

// the hero copy waits for the boot intro (go = intro finished)
const rise = (delay, go) => ({
  initial: { opacity: 0, y: 18 },
  animate: go ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
  transition: { duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] },
});

const jump = (id) => (e) => {
  e.preventDefault();
  scrollToId(id);
};

export default function Hero({ go = true }) {
  const { scrollY } = useScroll();
  const fade = useTransform(scrollY, [0, 420], [1, 0]);

  return (
    <section id="home" className="section left hero">
      <div className="hero-shade" />
      <motion.div className="hero-copy" style={{ opacity: fade }}>
        <motion.p className="hero-hello" {...rise(0.15, go)}>
          Hi, I&rsquo;m
        </motion.p>
        <motion.h1 className="hero-name" {...rise(0.3, go)}>
          Divya
          <br />
          <em>Bharat</em>
        </motion.h1>
        <motion.p className="hero-line" {...rise(0.55, go)}>
          I make web apps with React and Django, write scrapers for data that&rsquo;s awkward to get, and sometimes build the whole thing
          in 3D.
        </motion.p>
        <motion.p className="hero-links" {...rise(0.75, go)}>
          <a href="#projects" onClick={jump("projects")}>See what I&rsquo;ve built</a>
          <a href="#contact" onClick={jump("contact")}>Write to me</a>
          <a href="/Divya_Bharat_Resume.pdf" download="Divya_Bharat_Resume.pdf">Résumé</a>
        </motion.p>
        <motion.p className="hero-foot" {...rise(1.0, go)}>
          Interning at Sarthi EPC &nbsp;·&nbsp; B.Tech at KIET &nbsp;·&nbsp; keep scrolling, the desk follows
        </motion.p>
      </motion.div>
    </section>
  );
}
