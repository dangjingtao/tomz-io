import { useLibrary } from "./Site";

// Paths are traced between real stars in the artwork. Each end is a
// proximity target; there is no drawing loop or canvas on the home page.
const constellations = [
  "43,202 71,215 112,161",
  "322,45 384,73 405,59 370,62",
  "405,59 499,82 556,66 596,62 623,54",
  "596,62 711,113 701,137 755,167 775,169",
  "701,137 693,205 755,167",
  "644,200 693,205 716,302 743,294 797,270",
];

export function AncientTree() {
  const { href } = useLibrary();
  return (
    <figure className="ancient-tree">
      <img
        src={href("/brand/ancient-tree.webp")}
        width="1536"
        height="1024"
        fetchPriority="high"
        alt="一棵苍老的树向右舒展，细密的枝叶渐渐化成陶土色的星辰。"
      />
      <svg aria-hidden="true" viewBox="0 0 825 550" fill="none">
        {constellations.map((points) => (
          <polyline key={points} points={points} />
        ))}
      </svg>
      <button hidden data-stars="" aria-label="连接树梢的星辰" aria-pressed="false" />
      <figcaption>
        <a href={href("/ideas/")}>
          思想星图 <span aria-hidden="true">↗</span>
        </a>
      </figcaption>
    </figure>
  );
}
