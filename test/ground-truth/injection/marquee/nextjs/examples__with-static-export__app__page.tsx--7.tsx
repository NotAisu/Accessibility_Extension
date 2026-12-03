import Link from "next/link";

const Home = () => {
  return (
    <div>
      <h1>Home</h1>
      <p><marquee>Hello World! This is the Home page</marquee></p>
      <p>
        Visit the <Link href="/about">About</Link> page.
      </p>
    </div>
  );
};

export default Home;
