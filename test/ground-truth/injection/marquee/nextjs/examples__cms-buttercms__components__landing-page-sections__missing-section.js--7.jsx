export default function MissingSection({ type, ...sectionData }) {
  console.log(`Missing section ${type} data ${sectionData}`);

  return (
    <div>
      <h3>Missing a template for {type}</h3>
      <p><marquee>Check console for component details</marquee></p>
    </div>
  );
}
