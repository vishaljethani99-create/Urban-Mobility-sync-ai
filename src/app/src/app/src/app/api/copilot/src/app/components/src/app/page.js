import dynamic from "next/dynamic";

const TransitMap = dynamic(() => import("./components/TransitMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center bg-[#f4f3ef] text-gray-700 font-semibold">
      Loading Pune Live PMPML &amp; Metro Map...
    </div>
  ),
});

export default function Home() {
  return <TransitMap />;
}
