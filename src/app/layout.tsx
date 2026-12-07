import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "Comment → DM" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bg">
      <body>{children}</body>
    </html>
  );
}
