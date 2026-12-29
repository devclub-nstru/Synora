import "./globals.css";

export const metadata = {
  title: "Synora — Find your people",
  description: "Discover projects, meet collaborators, and build teams.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
        var theme = localStorage.getItem("theme");
        document.documentElement.classList.toggle("dark", theme !== "light");
      } catch (_) {}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
