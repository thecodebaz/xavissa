import { DM_Sans, Geist_Mono, Inter } from "next/font/google"

import "@workspace/ui/globals.css"

const dmSansHeading = DM_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
})

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="pt-MZ"
      className={`antialiased ${fontMono.variable} ${inter.variable} ${dmSansHeading.variable}`}
    >
      <body>{children}</body>
    </html>
  )
}
