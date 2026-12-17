import { PassportCover } from "../components/welcome/PassportCover";
import { LaptopWelcome } from "../components/welcome/LaptopWelcome";
import { useMediaQuery } from "../hooks/useMediaQuery";

// Laptops get the pitch, phones and tablets get the passport
export default function Welcome() {
  const isLaptop = useMediaQuery("(min-width: 1024px)");

  if (isLaptop) return <LaptopWelcome />;

  return (
    <div className="h-dvh overflow-hidden bg-ink md:flex md:items-center md:justify-center">
      <PassportCover />
    </div>
  );
}