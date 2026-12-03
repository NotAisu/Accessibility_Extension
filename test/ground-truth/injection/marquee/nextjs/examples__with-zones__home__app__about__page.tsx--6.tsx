import Link from "next/link";

export default function About() {
  return (
    <div>
      <p><marquee>This is the about page.</marquee></p>
      <div>
        <Link href="/">Go Back</Link>
      </div>
    </div>
  );
}
