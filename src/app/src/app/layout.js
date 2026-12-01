import "./globals.css";

export const metadata = {
  title: "MetroBus Sync | Pune Live PMPML & Metro AI Copilot",
  description: "Live PMPML Fleet Telemetry + Pune Metro Pink Line Transfer Assistant powered by Gemini",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
