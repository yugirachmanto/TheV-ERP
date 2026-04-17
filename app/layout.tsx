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
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
