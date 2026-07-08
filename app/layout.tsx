import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "react-hot-toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "LinkMask — Short URLs that hide the source",
  description: "Turn any long URL into a short, masked link under your own domain.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className="min-h-screen bg-bg font-sans antialiased">
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#141416",
                color: "#e5e5e7",
                border: "1px solid #232326",
              },
            }}
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
