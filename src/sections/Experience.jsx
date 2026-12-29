import Reveal from "../components/Reveal";
import { experience, education, achievements } from "../data";

export default function Experience() {
  return (
    <section id="experience" className="section left">
      <div className="note wide">
        <Reveal>
          <h2 className="note-title">
            Where I&rsquo;ve <em>worked,</em> and studied.
          </h2>
        </Reveal>
        {experience.map((e, i) => (
          <Reveal key={e.role} delay={0.06 + i * 0.06} y={16}>
            <article className="job">
              <p className="job-when">{e.date}</p>
              <div>
                <h3>
                  {e.role}, <span>{e.company}</span>
                </h3>
                <ul>
                  {e.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            </article>
          </Reveal>
        ))}
        <Reveal delay={0.1} y={16}>
          <div className="also">
            <div>
              <h4>Studied</h4>
              {education.map((e) => (
                <p key={e.school}>
                  <b>{e.school}</b>
                  {e.detail}, {e.years}
                </p>
              ))}
            </div>
            <div>
              <h4>Also</h4>
              {achievements.map((a) => (
                <p key={a.title}>
                  <b>{a.title}</b>
                  {a.detail}
                </p>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
