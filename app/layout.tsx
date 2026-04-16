import type { Metadata } from "next";
import "./globals.css";
import "flatpickr/dist/flatpickr.css";

export const metadata: Metadata = {
  title: "d'Virtue ERP — Enterprise Resource Planning",
  description:
    "Complete ERP system covering Financial Management, Procurement, Sales & CRM, HR, Manufacturing, Projects, Assets, Analytics, and Administration.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
