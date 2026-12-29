import Reveal from "../components/Reveal";

export default function About() {
  return (
    <section id="about" className="section right">
      <div className="note">
        <Reveal>
          <h2 className="note-title">
            I like building things that <em>work end to end.</em>
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p>
            I&rsquo;m doing my B.Tech in Computer Science at KIET, Ghaziabad. Most of what I know I picked up by building: a React front-end here, a Django
            API there, now and then a machine-learning model behind it.
          </p>
        </Reveal>
        <Reveal delay={0.16}>
          <p>
            Right now I&rsquo;m a full-stack intern at Sarthi EPC, where I also write scrapers. Before that I spent three months as an SDE intern at StudyDekho. I
            built the Partial Builder for BidVeda, and I&rsquo;ve reached the finals of two national hackathons.
          </p>
        </Reveal>
        <Reveal delay={0.24}>
          <p className="note-facts">
            10+ projects shipped<span>/</span>2 internships<span>/</span>2 national hackathon finals<span>/</span>2 years in my college&rsquo;s DevOps club
          </p>
        </Reveal>
      </div>
    </section>
  );
}
