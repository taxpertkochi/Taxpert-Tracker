import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Taxpert — Client & Work Tracker",
  description: "Internal client and work tracker for Taxpert GCC",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
