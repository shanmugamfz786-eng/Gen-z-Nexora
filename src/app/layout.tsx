import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gen Z Neural-X | Client Portal",
  description: "Secure multi-tenant client management portal for Gen Z Neural-X.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
